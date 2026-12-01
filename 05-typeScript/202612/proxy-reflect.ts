// Proxy 与 Reflect 示例
// Proxy：在目标对象前架设一层「拦截器」，拦截对其的各种操作（读/写/枚举/函数调用等）。
// Reflect：把 Object 上的一些命令式操作（如 delete、in、函数调用）转成函数式 API，
//         且与 Proxy 的每个 trap 一一对应，通常在 trap 内用 Reflect.* 完成「默认行为」。
//
// 编译：tsc（使用同目录 tsconfig.json）→ 输出到 ./dist
// 运行：node ./dist/proxy-reflect.js

export {}; // 标记为模块，避免与同目录其他文件共享全局作用域

/* ================== 1. 基础：get / set 拦截 + Reflect 转发 ================== */
console.log('========== 1. 基础 get / set ==========');

interface Person {
    name: string;
    age: number;
}

const person: Person = { name: '张三', age: 20 };

// handler 里的每个方法叫「trap（捕获器）」
const proxy1 = new Proxy<Person>(person, {
    // 读属性时触发
    get(target, prop, receiver) {
        console.log(`  [get] 读取 ${String(prop)}`);
        // Reflect.get 等价于 target[prop]，但正确处理了 getter 中的 this（receiver）
        return Reflect.get(target, prop, receiver);
    },
    // 写属性时触发，返回 boolean 表示是否成功
    set(target, prop, value, receiver) {
        console.log(`  [set] 写入 ${String(prop)} = ${value}`);
        return Reflect.set(target, prop, value, receiver);
    },
});

console.log('name =', proxy1.name); // 触发 get
proxy1.age = 21; // 触发 set
console.log('原始对象也被改了：', person.age); // 21（默认操作转发到了 target）

/* ================== 2. 实践：带校验的代理 ================== */
console.log('\n========== 2. set 校验代理 ==========');

interface Validated {
    count: number;
}
const validated = new Proxy<Validated>({ count: 0 }, {
    set(target, prop, value) {
        // 只允许 count 为非负整数
        if (prop === 'count') {
            if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
                throw new TypeError('count 必须是非负整数');
            }
        }
        return Reflect.set(target, prop, value);
    },
});

validated.count = 10;
console.log('count =', validated.count); // 10
try {
    validated.count = -1; // 抛错
} catch (e) {
    console.log('  拦截异常：', (e as Error).message);
}

/* ================== 3. 实践：默认值 + 只读代理 ================== */
console.log('\n========== 3. 默认值 / 只读代理 ==========');

// 3.1 访问不存在的属性时返回默认值，而不是 undefined
const withDefault = new Proxy<Record<string, number>>(
    { a: 1 },
    {
        get(target, prop) {
            if (prop in target) {
                return Reflect.get(target, prop);
            }
            return 0; // 默认值
        },
    },
);
console.log('a =', withDefault.a, ', 不存在的 b =', withDefault.b); // 1 , 0

// 3.2 只读：任何写入都拒绝（返回 false 或抛错）
const frozen = new Proxy({ value: 42 } as { value: number }, {
    set() {
        console.log('  [只读] 写入被拒绝');
        return false; // 严格模式下返回 false 会抛 TypeError
    },
    deleteProperty() {
        console.log('  [只读] 删除被拒绝');
        return false;
    },
});
try {
    (frozen as any).value = 100;
} catch (e) {
    console.log('  写入抛错：', (e as Error).message);
}

/* ================== 4. 更多 trap：has / deleteProperty / ownKeys ================== */
console.log('\n========== 4. has / deleteProperty / ownKeys ==========');

const secret = new Proxy(
    { public: '可见', _private: '隐藏', password: '123456' } as Record<string, string>,
    {
        // 拦截 prop in proxy
        has(target, prop) {
            if (String(prop).startsWith('_') || prop === 'password') return false;
            return Reflect.has(target, prop);
        },
        // 拦截 delete
        deleteProperty(target, prop) {
            if (String(prop).startsWith('_')) {
                console.log(`  [protect] 不允许删除 ${String(prop)}`);
                return false;
            }
            return Reflect.deleteProperty(target, prop);
        },
        // 拦截 Object.keys / for...in / Object.getOwnPropertyNames
        ownKeys(target) {
            // 过滤掉以 _ 开头和 password
            return Reflect.ownKeys(target).filter(
                (k) => !String(k).startsWith('_') && k !== 'password',
            );
        },
    },
);

console.log("'public' in secret =", 'public' in secret); // true
console.log("'password' in secret =", 'password' in secret); // false（被 has 隐藏）
console.log('Object.keys =', Object.keys(secret)); // [ 'public' ]
try {
    delete (secret as any)._private;
} catch (e) {
    console.log('  删除抛错：', (e as Error).message);
}

/* ================== 5. 函数代理：apply / construct ================== */
console.log('\n========== 5. apply / construct ==========');

function sum(a: number, b: number): number {
    return a + b;
}

// 包装函数：记录入参与返回值
const loggedSum = new Proxy(sum, {
    apply(target, thisArg, args) {
        console.log(`  [apply] 调用 ${target.name}(${args.join(', ')})`);
        const result = Reflect.apply(target, thisArg, args);
        console.log(`  [apply] 返回 ${result}`);
        return result;
    },
});
console.log('结果 =', loggedSum(2, 3)); // 5

// 包装构造函数：new 时拦截
class User {
    constructor(public name: string) {}
}
const UserProxy = new Proxy(User, {
    construct(target, args) {
        console.log(`  [construct] new ${target.name}(${args.join(', ')})`);
        return Reflect.construct(target, args);
    },
});
const u = new UserProxy('李四');
console.log('实例 name =', u.name); // 李四

/* ================== 6. 实践：简易响应式（Vue 响应式原理雏形） ================== */
console.log('\n========== 6. 简易响应式 ==========');

// 6.1 依赖收集桶：属性 -> 订阅该属性的副作用函数集合
const bucket = new Map<object, Map<string | symbol, Set<() => void>>>();
let activeEffect: (() => void) | null = null;

/** 注册一个副作用函数，运行时会自动收集它访问到的属性 */
function effect(fn: () => void): void {
    activeEffect = fn;
    fn(); // 先执行一次，触发 get 进行依赖收集
    activeEffect = null;
}

function reactive<T extends object>(target: T): T {
    return new Proxy(target, {
        get(obj, key, receiver) {
            // 收集依赖：把当前 activeEffect 加到 key 的集合里
            if (activeEffect) {
                let depsMap = bucket.get(obj);
                if (!depsMap) bucket.set(obj, (depsMap = new Map()));
                let deps = depsMap.get(key);
                if (!deps) depsMap.set(key, (deps = new Set()));
                deps.add(activeEffect);
            }
            return Reflect.get(obj, key, receiver);
        },
        set(obj, key, value, receiver) {
            const ok = Reflect.set(obj, key, value, receiver);
            // 触发依赖：通知所有订阅了该 key 的副作用重新执行
            const depsMap = bucket.get(obj);
            const deps = depsMap?.get(key);
            deps?.forEach((fn) => fn());
            return ok;
        },
    }) as T;
}

const state = reactive({ count: 0, name: '计数器' });

// 副作用：每次 count 变化都会重新运行
effect(() => {
    console.log(`  渲染：${state.name} = ${state.count}`);
});
// 首次注册时打印：渲染：计数器 = 0

state.count = 1; // 触发副作用：渲染：计数器 = 1
state.count = 2; // 触发副作用：渲染：计数器 = 2
state.name = '新名字'; // 触发副作用：渲染：新名字 = 2

/* ================== 7. Proxy 的限制与注意 ================== */
console.log('\n========== 7. 注意事项 ==========');

// 7.1 数组代理同样可行
const arr = new Proxy([1, 2, 3], {
    get(target, prop) {
        console.log(`  [arr get] ${String(prop)}`);
        return Reflect.get(target, prop);
    },
});
console.log('arr[0] =', arr[0]); // 触发 get
console.log('arr.length =', arr.length); // 触发 get（length 也是属性访问）
arr.push(4); // push 会触发多次 get/set（内部读取 length 等）

// 7.2 原始类型不能被代理；代理的是「对象」
// 7.3 typeof 操作符不会触发 trap，但 instanceof 会触发 getPrototypeOf
// 7.4 Proxy 不透明：proxy !== target（=== 比较为 false）
const raw = { x: 1 };
const p = new Proxy(raw, {});
console.log('proxy === target ?', p === raw); // false
console.log('proxy.x === target.x ?', p.x === raw.x); // true（值相同）
