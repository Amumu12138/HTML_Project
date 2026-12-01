// 发布订阅模式（Publish / Subscribe）
// 编译运行：tsc 20261201.ts --target es2020 --lib es2020,dom --strict --outDir /tmp/pubsub && node /tmp/pubsub/20261201.js

/**
 * 事件映射表：事件名 -> 该事件回调接收的参数元组
 * 例如：{ login: [name: string, age: number]; logout: [] }
 * 表示 emit('login', name, age) 与 emit('logout')
 */

export {}; // 标记为模块，避免与同目录其他文件共享全局作用域

/** 某个事件对应的监听器函数类型 */
type Listener<T extends any[]> = (...args: T) => void;

/** 订阅后返回的取消订阅函数，调用即可解绑 */
type Unsubscribe = () => void;

/**
 * 类型安全的发布订阅中心
 * 泛型 E 约束为「自身所有键的值都是数组」，这样 interface / type 定义的事件表都能通过校验，
 * 在 on / emit 时获得完整的参数类型提示
 */
class PubSub<E extends Record<keyof E, any[]>> {
    /** 事件名 -> 监听器集合 */
    private listeners: Map<keyof E, Set<Listener<any>>> = new Map();

    /**
     * 订阅事件，返回取消订阅函数
     * @param event 事件名
     * @param fn 监听器，参数类型由事件映射表推导
     */
    on<K extends keyof E>(event: K, fn: Listener<E[K]>): Unsubscribe {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, new Set());
        }
        this.listeners.get(event)!.add(fn);
        // 返回一个闭包，调用即解绑，避免外部再记 event/fn
        return () => this.off(event, fn);
    }

    /** 只订阅一次：触发后自动解绑 */
    once<K extends keyof E>(event: K, fn: Listener<E[K]>): Unsubscribe {
        const wrapper: Listener<E[K]> = (...args) => {
            this.off(event, wrapper);
            fn(...args);
        };
        return this.on(event, wrapper);
    }

    /** 取消某个事件的某个监听器 */
    off<K extends keyof E>(event: K, fn: Listener<E[K]>): void {
        const set = this.listeners.get(event);
        if (set) {
            set.delete(fn);
            // 集合清空后删掉 key，保持 map 干净
            if (set.size === 0) this.listeners.delete(event);
        }
    }

    /** 清空某个事件（不传 event 则清空全部）的所有监听器 */
    offAll<K extends keyof E>(event?: K): void {
        if (event === undefined) {
            this.listeners.clear();
        } else {
            this.listeners.delete(event);
        }
    }

    /** 发布事件：同步依次触发该事件的所有监听器 */
    emit<K extends keyof E>(event: K, ...args: E[K]): void {
        // 拷贝一份再遍历，防止监听器在执行中 off 导致遍历异常
        const set = this.listeners.get(event);
        if (!set) return;
        for (const fn of Array.from(set)) {
            fn(...args);
        }
    }

    /** 某事件当前的监听器数量（调试用） */
    listenerCount<K extends keyof E>(event: K): number {
        return this.listeners.get(event)?.size ?? 0;
    }
}

/* ============================== 演示 ============================== */

// 1) 定义本应用的事件映射表：事件名 -> 回调参数元组
interface AppEvents {
    login: [name: string, age: number];
    logout: [];
    message: [text: string];
}

const bus = new PubSub<AppEvents>();

// 2) 订阅 login，拿到取消函数
const offLogin = bus.on('login', (name, age) => {
    console.log(`[login] ${name} 登录，年龄 ${age}`);
});

// 3) 订阅 message
bus.on('message', (text) => {
    console.log(`[message] 收到消息：${text}`);
});

// 4) once：只触发一次
bus.once('login', (name) => {
    console.log(`[once] 首次登录欢迎：${name}`);
});

console.log('--- 第一次发布 login ---');
bus.emit('login', '张三', 20); // 两个监听器都会触发

console.log('--- 第二次发布 login ---');
bus.emit('login', '李四', 22); // once 的那个已自动解绑，不再触发

console.log('--- 取消 login 订阅后再发布 ---');
offLogin(); // 解绑普通 login 监听器
bus.emit('login', '王五', 25); // 没有任何输出

console.log('--- 发布 message 与 logout ---');
bus.emit('message', '你好世界');
bus.emit('logout'); // logout 没有监听器，不会报错

console.log('login 监听器数量：', bus.listenerCount('login')); // 0
bus.offAll(); // 清空全部
