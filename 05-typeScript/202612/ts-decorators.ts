// TypeScript @decorator 语法特性示例
// 采用经典的「实验性装饰器」(experimentalDecorators)，覆盖：
//   装饰器工厂、类装饰器、方法装饰器、属性装饰器、访问器装饰器、参数装饰器
//
// 注：TypeScript 还有一套较新的 TC39 标准装饰器（TS 5.0+，无需开关），
//     其签名与本文件示例不同；本文件演示的是应用最广的实验性装饰器写法。
//
// 编译：tsc（使用同目录 tsconfig.json，开启 experimentalDecorators）→ 输出到 ./dist
// 运行：node ./dist/ts-decorators.js
// 等价单文件命令：tsc ts-decorators.ts --target es2020 --lib es2020,dom --strict --skipLibCheck --experimentalDecorators --outDir /tmp/tsdec
// 未开启 emitDecoratorMetadata，因此无需 reflect-metadata 运行时依赖。

export {}; // 标记为模块，避免与同目录其他文件共享全局作用域

/* ============================================================
 * 1. 装饰器工厂：本身不是装饰器，而是「返回装饰器」的函数，
 *    好处是可以像 @logClass('User') 这样传参。
 * ============================================================ */
function logClass(tag: string) {
    // 返回真正的类装饰器：拦截构造函数，实例化时打日志
    return function <T extends { new (...args: any[]): {} }>(constructor: T): T {
        // 返回一个继承原类的新构造函数（不破坏原类）
        return class extends constructor {
            constructor(...args: any[]) {
                super(...args);
                console.log(`[${tag}] 实例化 ${constructor.name}`);
            }
        };
    };
}

/* ============================================================
 * 2. 类装饰器：直接作用于构造函数本身（无工厂、无参数）。
 * ============================================================ */
function sealed(constructor: Function): void {
    // 密封构造函数与其原型，禁止再添加属性
    Object.seal(constructor);
    Object.seal(constructor.prototype);
    console.log(`[sealed] 已密封类 ${constructor.name}，禁止扩展`);
}

/* ============================================================
 * 3. 方法装饰器：包裹方法，记录入参 / 返回值 / 耗时。
 *    签名：(target, propertyKey, descriptor) => descriptor | void
 * ============================================================ */
function logMethod(
    target: Object,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
): PropertyDescriptor {
    const original = descriptor.value as (...args: any[]) => any;
    descriptor.value = function (this: any, ...args: any[]) {
        const start = Date.now();
        const result = original.apply(this, args);
        const cost = Date.now() - start;
        console.log(
            `[logMethod] ${String(propertyKey)}(${args.map(String).join(', ')}) => ${result} (${cost}ms)`,
        );
        return result;
    };
    return descriptor;
}

/* ============================================================
 * 4. 属性装饰器：用 getter/setter 替换原属性，实现写入时格式化。
 *    签名：(target, propertyKey) => void
 * ============================================================ */
function format(target: Object, propertyKey: string | symbol): void {
    const storeKey = Symbol(String(propertyKey)); // 用 Symbol 做私有存储，避免命名冲突
    Object.defineProperty(target, propertyKey, {
        get(this: any) {
            return this[storeKey];
        },
        set(this: any, value: string) {
            // 写入时去首尾空格
            this[storeKey] = String(value).trim();
        },
        enumerable: true,
        configurable: true,
    });
}

/* ============================================================
 * 5. 访问器（getter/setter）装饰器：这里用工厂传最小值，对 setter 钳制。
 *    与方法装饰器签名相同，但作用于 descriptor 的 get/set。
 * ============================================================ */
function minAge(min: number) {
    return function (
        target: Object,
        propertyKey: string | symbol,
        descriptor: PropertyDescriptor,
    ): PropertyDescriptor {
        const originalSet = descriptor.set;
        descriptor.set = function (this: any, value: number) {
            if (value < min) {
                console.log(`[minAge] ${String(propertyKey)}=${value} 小于 ${min}，已钳制为 ${min}`);
                value = min;
            }
            originalSet?.call(this, value);
        };
        return descriptor;
    };
}

/* ============================================================
 * 6. 参数装饰器：标记「必填参数」的下标，供方法装饰器在调用时校验。
 *    签名：(target, propertyKey, parameterIndex) => void
 *    单独使用意义不大，通常配合方法装饰器读取元数据。
 * ============================================================ */

// 用模块级 Map 暂存「方法名 -> 必填参数下标列表」（替代 reflect-metadata）
const requiredParams = new Map<string, number[]>();

function required(
    target: Object,
    propertyKey: string | symbol | undefined,
    parameterIndex: number,
): void {
    const key = String(propertyKey);
    const list = requiredParams.get(key) ?? [];
    list.push(parameterIndex);
    requiredParams.set(key, list);
}

function validate(
    target: Object,
    propertyKey: string | symbol,
    descriptor: PropertyDescriptor,
): PropertyDescriptor {
    const original = descriptor.value as (...args: any[]) => any;
    const indices = requiredParams.get(String(propertyKey)) ?? [];
    descriptor.value = function (this: any, ...args: any[]) {
        for (const i of indices) {
            if (args[i] === undefined || args[i] === null || args[i] === '') {
                throw new Error(`[validate] ${String(propertyKey)} 的第 ${i} 个参数必填`);
            }
        }
        return original.apply(this, args);
    };
    return descriptor;
}

/* ============================== 演示 ============================== */

// 类装饰器组合规则：装饰器表达式从上到下「求值」，但从下到上「应用」
// —— 离 class 最近的装饰器最先/最内层应用。
// 这里 @sealed 最近 → 先作用于原始 User（拿到正确类名），
//      @logClass 在外层 → 再包裹，实例化时打日志。
@logClass('User')
@sealed
class User {
    // 属性装饰器：写入时自动 trim
    @format
    name: string;

    private _age: number = 0;

    constructor(name: string) {
        this.name = name;
    }

    // 访问器装饰器：setter 钳制最小值
    @minAge(0)
    set age(v: number) {
        this._age = v;
    }
    get age(): number {
        return this._age;
    }

    // 方法装饰器 + 参数装饰器协同：日志 + 必填校验
    @validate
    @logMethod
    greet(@required greeting: string): string {
        return `${greeting}，我是 ${this.name}`;
    }
}

const user = new User('  张三  '); // 触发 logClass
console.log('格式化后的 name：', user.name); // 张三（首尾空格已去除）

user.age = -5; // 触发 minAge 钳制
console.log('钳制后的 age：', user.age); // 0

console.log(user.greet('你好')); // 正常调用，logMethod 记录

try {
    user.greet(''); // 触发 validate 必填校验，抛错
} catch (e) {
    console.log('捕获异常：', (e as Error).message);
}
