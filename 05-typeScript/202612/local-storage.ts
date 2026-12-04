// TypeScript 封装 LocalStorage（支持过期时间 / 类型推导 / 版本控制 / 降级）
//
// 设计要点：
//   1. 泛型 Schema：set/get 的键和值都有类型约束，写错键或值会在编译期报错
//   2. 统一信封结构：{ v: 版本, d: 数据, e: 过期时间戳, t: 写入时间 }
//   3. 过期读取：读取时判断，过期立即删除并返回 null
//   4. 版本控制：结构升级后旧数据自动失效，但不会被删除（降级兼容）
//   5. 容错：JSON 损坏、隐私模式、配额超限都有兜底
//   6. 驱动抽象：浏览器用 localStorage，Node/隐私模式自动降级为内存实现
//
// 编译：tsc（使用同目录 tsconfig.json，开启 --strict）→ 输出到 ./dist
// 运行：node ./dist/local-storage.js

export {}; // 标记为模块，避免与同目录其他文件共享全局作用域

/* ===================== 1. 存储驱动抽象 ===================== */
// 只依赖 Storage 的这几个方法，localStorage 天然满足该接口（结构化类型）
export interface StorageDriver {
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
    key(index: number): string | null;
    readonly length: number;
}

/** 内存实现：Node 环境、浏览器隐私模式下的降级方案 */
export class MemoryStorage implements StorageDriver {
    private readonly map = new Map<string, string>();

    getItem(key: string): string | null {
        return this.map.has(key) ? this.map.get(key)! : null;
    }
    setItem(key: string, value: string): void {
        this.map.set(key, value);
    }
    removeItem(key: string): void {
        this.map.delete(key);
    }
    key(index: number): string | null {
        return Array.from(this.map.keys())[index] ?? null;
    }
    get length(): number {
        return this.map.size;
    }
}

/** 优先用真实 localStorage，不可用（不存在/被禁用/配额满）时降级为内存存储 */
export function createDefaultDriver(): StorageDriver {
    try {
        if (typeof localStorage !== 'undefined') {
            const probe = `__ls_probe__${Date.now()}`;
            localStorage.setItem(probe, '1');
            localStorage.removeItem(probe);
            return localStorage;
        }
    } catch {
        // Safari 隐私模式等场景会直接抛错，走降级
    }
    return new MemoryStorage();
}

/* ===================== 2. 数据信封与错误类型 ===================== */
/** 实际写入存储的结构（对外不可见） */
export interface Envelope<T> {
    /** 写入时间的毫秒时间戳，便于调试与统计 */
    t: number;
    /** 数据版本，与当前 store 的 version 不一致时视为失效 */
    v: number;
    /** 数据本体 */
    d: T;
    /** 过期时间戳（毫秒）；null 表示永不过期 */
    e: number | null;
}

export class StorageError extends Error {
    constructor(
        message: string,
        readonly cause?: unknown,
    ) {
        super(message);
        this.name = 'StorageError';
    }
}

/** 类型守卫：校验从存储里读出来的未知结构 */
function isEnvelope(value: unknown): value is Envelope<unknown> {
    if (typeof value !== 'object' || value === null) return false;
    const env = value as Partial<Envelope<unknown>>;
    return (
        typeof env.v === 'number' &&
        typeof env.t === 'number' &&
        (env.e === null || typeof env.e === 'number') &&
        'd' in env
    );
}

/* ===================== 3. 核心封装 ===================== */
export interface LocalStoreOptions {
    /** 键前缀，避免与其他应用/库的键冲突，默认 'app:' */
    prefix?: string;
    /** 数据结构版本，默认 1；结构升级时 +1 可让旧数据自动失效 */
    version?: number;
    /** 自定义驱动，默认自动选择 localStorage 或内存实现 */
    driver?: StorageDriver;
}

export class LocalStore<Schema extends object> {
    private readonly prefix: string;
    private readonly version: number;
    private readonly driver: StorageDriver;

    constructor(options: LocalStoreOptions = {}) {
        this.prefix = options.prefix ?? 'app:';
        this.version = options.version ?? 1;
        this.driver = options.driver ?? createDefaultDriver();
    }

    /** 拼上命名空间前缀，得到真实存储键 */
    private fullKey(key: string): string {
        return `${this.prefix}${key}`;
    }

    /**
     * 写入数据
     * @param ttl 可选，单位毫秒；传正数则在该时长后过期，不传或 <=0 表示永不过期
     */
    set<K extends keyof Schema & string>(key: K, value: Schema[K], ttl?: number): void {
        if (value === undefined) {
            throw new StorageError(`[${key}] 不能写入 undefined，请使用 remove() 删除`);
        }

        const now = Date.now();
        const envelope: Envelope<Schema[K]> = {
            t: now,
            v: this.version,
            d: value,
            e: typeof ttl === 'number' && ttl > 0 ? now + ttl : null,
        };

        let raw: string;
        try {
            raw = JSON.stringify(envelope);
        } catch (err) {
            // 循环引用、BigInt 等无法序列化的值
            throw new StorageError(`[${key}] 序列化失败，可能包含循环引用`, err);
        }

        try {
            this.driver.setItem(this.fullKey(key), raw);
        } catch (err) {
            // 常见于 QuotaExceededError（存储空间不足）
            throw new StorageError(`[${key}] 写入失败，可能是存储空间不足`, err);
        }
    }

    /** 读取数据；不存在、已过期、版本不符、数据损坏都返回 null */
    get<K extends keyof Schema & string>(key: K): Schema[K] | null {
        const full = this.fullKey(key);
        const raw = this.driver.getItem(full);
        if (raw === null) return null;

        const env = this.decode(full, raw);
        if (env === null) return null;

        // 版本不符：不删除，留给旧版本代码继续读取（降级兼容）
        if (env.v !== this.version) return null;

        if (this.isExpired(env)) {
            this.driver.removeItem(full);
            return null;
        }
        return env.d as Schema[K];
    }

    /** 读取数据，不存在时返回默认值 */
    getOr<K extends keyof Schema & string>(key: K, fallback: Schema[K]): Schema[K] {
        const value = this.get(key);
        return value === null ? fallback : value;
    }

    /** 判断键是否存在且有效 */
    has<K extends keyof Schema & string>(key: K): boolean {
        return this.get(key) !== null;
    }

    /** 删除单个键 */
    remove<K extends keyof Schema & string>(key: K): void {
        this.driver.removeItem(this.fullKey(key));
    }

    /** 清空当前命名空间下的全部键 */
    clear(): void {
        for (const full of this.collectFullKeys()) {
            this.driver.removeItem(full);
        }
    }

    /** 列出当前命名空间下仍然有效的键（已排除过期的） */
    keys(): string[] {
        return this.collectFullKeys()
            .filter((full) => {
                const raw = this.driver.getItem(full);
                if (raw === null) return false;
                const env = this.decode(full, raw);
                if (env === null) return false;
                if (env.v !== this.version) return false;
                if (this.isExpired(env)) {
                    this.driver.removeItem(full);
                    return false;
                }
                return true;
            })
            .map((full) => full.slice(this.prefix.length));
    }

    /** 有效条目数量 */
    size(): number {
        return this.keys().length;
    }

    /**
     * 剩余有效期（毫秒）
     * - 不存在 / 已过期 / 版本不符 → 0
     * - 永不过期 → Infinity
     */
    getRemaining<K extends keyof Schema & string>(key: K): number {
        const full = this.fullKey(key);
        const raw = this.driver.getItem(full);
        if (raw === null) return 0;

        const env = this.decode(full, raw);
        if (env === null || env.v !== this.version) return 0;
        if (env.e === null) return Infinity;
        return Math.max(0, env.e - Date.now());
    }

    /** 续期（滑动过期）：仅对已存在且未过期的键生效 */
    touch<K extends keyof Schema & string>(key: K, ttl: number): boolean {
        const full = this.fullKey(key);
        const raw = this.driver.getItem(full);
        if (raw === null) return false;

        const env = this.decode(full, raw);
        if (env === null || env.v !== this.version || this.isExpired(env)) {
            // 已失效的顺手清掉
            this.driver.removeItem(full);
            return false;
        }

        env.e = ttl > 0 ? Date.now() + ttl : null;
        this.driver.setItem(full, JSON.stringify(env));
        return true;
    }

    /** 批量清理失效条目（过期 / 损坏 / 版本不符），返回清理数量 */
    clearExpired(): number {
        let removed = 0;
        for (const full of this.collectFullKeys()) {
            const raw = this.driver.getItem(full);
            if (raw === null) continue;

            const env = this.decode(full, raw, false);
            if (env === null || env.v !== this.version || this.isExpired(env)) {
                this.driver.removeItem(full);
                removed++;
            }
        }
        return removed;
    }

    /* ---------------- 内部工具 ---------------- */

    /** 收集当前命名空间下的真实键（可能包含失效数据） */
    private collectFullKeys(): string[] {
        const result: string[] = [];
        for (let i = 0; i < this.driver.length; i++) {
            const key = this.driver.key(i);
            if (key !== null && key.startsWith(this.prefix)) result.push(key);
        }
        return result;
    }

    /**
     * 解析信封
     * @param removeInvalid 是否在解析失败时删除脏数据（默认 true）
     */
    private decode(fullKey: string, raw: string, removeInvalid = true): Envelope<unknown> | null {
        try {
            const parsed: unknown = JSON.parse(raw);
            if (isEnvelope(parsed)) return parsed;
        } catch {
            // 非法 JSON，落到下面统一处理
        }
        if (removeInvalid) this.driver.removeItem(fullKey);
        return null;
    }

    private isExpired(env: Envelope<unknown>): boolean {
        return env.e !== null && Date.now() >= env.e;
    }
}

/* ===================== 4. 使用示例 ===================== */
// 定义应用需要持久化的数据形状：键 -> 值类型
interface AppSchema {
    token: string;
    user: { id: number; name: string; tags: string[] };
    theme: 'light' | 'dark';
    counter: number;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function main(): Promise<void> {
    // 显式传入驱动，便于演示；不传则自动使用 localStorage 或内存降级
    const driver = createDefaultDriver();
    const store = new LocalStore<AppSchema>({ prefix: 'demo:', version: 1, driver });
    store.clear();

    console.log('========== 1. 基本读写（自动序列化） ==========');
    store.set('user', { id: 1, name: '张三', tags: ['vip', 'dev'] });
    store.set('counter', 42);
    console.log('user =', store.get('user'));
    console.log('counter 类型安全，值为数字：', store.get('counter'));

    // 类型约束：键和值都由 Schema 决定，写错会在编译期报错
    // 下面这个函数仅用于编译期演示，不会被调用（避免真的写入脏数据）
    const typeSafetyDemo = (): void => {
        // @ts-expect-error 'blue' 不在 'light' | 'dark' 联合中
        store.set('theme', 'blue');
        // @ts-expect-error 'unknownKey' 未在 AppSchema 中声明
        store.set('unknownKey', 1);
    };
    void typeSafetyDemo;
    console.log('（set 的键与值类型由 AppSchema 约束，写错会编译报错，详见 typeSafetyDemo）');

    console.log('\n========== 2. 过期时间 ==========');
    store.set('token', 'abc123', 60); // 60ms 后过期
    console.log('刚写入，剩余有效期 =', store.getRemaining('token'), 'ms');
    console.log('立即读取 token =', store.get('token'));
    await sleep(80);
    console.log('80ms 后读取 token =', store.get('token')); // null
    console.log('底层键是否已被删除：', driver.getItem('demo:token') === null);

    console.log('\n========== 3. 版本控制 ==========');
    const v2Store = new LocalStore<AppSchema>({ prefix: 'demo:', version: 2, driver });
    console.log('v2 读取 v1 的 user =', v2Store.get('user')); // null（版本不符）
    console.log('v1 仍可读取 user =', store.get('user')?.name); // 张三（旧数据未被删除）

    console.log('\n========== 4. 续期 touch ==========');
    store.set('theme', 'dark', 100);
    console.log('续期前剩余 =', store.getRemaining('theme'), 'ms');
    const touched = store.touch('theme', 5000);
    console.log('续期成功 =', touched, '，续期后剩余 =', store.getRemaining('theme'), 'ms');

    console.log('\n========== 5. 查询与默认值 ==========');
    console.log('has("theme") =', store.has('theme'));
    console.log('has("nope") =', store.has('nope' as keyof AppSchema));
    console.log('getOr("token", "默认令牌") =', store.getOr('token', '默认令牌')); // token 已过期，走兜底
    console.log('有效键列表 =', store.keys(), '，数量 =', store.size());

    console.log('\n========== 6. 批量清理失效数据 ==========');
    store.set('token', 'will-expire', 10);
    await sleep(30);
    console.log('清理条数 =', store.clearExpired(), '（token 已过期）');

    console.log('\n========== 7. 脏数据容错 ==========');
    driver.setItem('demo:user', '{ 这不是 JSON');
    console.log('读取损坏数据 =', store.get('user')); // null
    console.log('脏数据已被自动删除：', driver.getItem('demo:user') === null);

    console.log('\n========== 8. 内存驱动（隔离环境） ==========');
    const isolated = new LocalStore<AppSchema>({ prefix: 'mem:', driver: new MemoryStorage() });
    isolated.set('counter', 7);
    console.log('隔离存储 counter =', isolated.get('counter'));
    console.log('与原 store 的键互不影响，keys =', isolated.keys());
}

void main();
