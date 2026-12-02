// TypeScript 泛型工具类型（Utility Types）手写实现
//
// 思路：不直接用内置的 Partial / Omit / ReturnType ...，而是自己用
//   映射类型（{[K in keyof T]: ...}）、条件类型（T extends U ? X : Y）、
//   infer 推断、as 键重映射、模板字面量 等基础能力重写一遍，
// 并用编译期断言验证与内置实现「完全等价」。
//
// 编译：tsc（使用同目录 tsconfig.json，开启 --strict）→ 输出到 ./dist
// 运行：node ./dist/utility-types.js

export {}; // 标记为模块，避免与同目录其他文件共享全局作用域

/* ===================== 1. 编译期断言工具 ===================== */
// Equal：判断两个类型是否「完全相同」（比条件类型双向 extends 更严格，能区分 any/unknown、可选修饰等）
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
// Expect：要求参数为 true，否则编译报错。用法：type _ = Expect<Equal<实际, 期望>>
type Expect<T extends true> = T;

// 业务基础类型，后面所有工具都拿它做测试用例
interface User {
    id: number;
    name: string;
    email: string;
    age?: number;
    readonly createdAt: Date;
    tags: string[];
}

/* ===================== 2. 对象类工具：Partial / Required / Readonly ===================== */
namespace My {
    // 把所有属性变为可选：在映射类型里加 ? 修饰符
    export type Partial<T> = { [K in keyof T]?: T[K] };

    // 把所有属性变为必填：-? 表示「去掉可选修饰符」
    export type Required<T> = { [K in keyof T]-?: T[K] };

    // 把所有属性变为只读：加 readonly 修饰符
    export type Readonly<T> = { readonly [K in keyof T]: T[K] };

    // 反向：-readonly 去掉只读修饰符
    export type Mutable<T> = { -readonly [K in keyof T]: T[K] };
}

type _Partial = Expect<Equal<My.Partial<User>, Partial<User>>>;
type _Required = Expect<Equal<My.Required<User>, Required<User>>>;
type _Readonly = Expect<Equal<My.Readonly<User>, Readonly<User>>>;

/* ===================== 3. 键筛选类：Pick / Omit / Record ===================== */
namespace My {
    // 从 T 中挑出键 K 组成的子对象
    export type Pick<T, K extends keyof T> = { [P in K]: T[P] };

    // 排除键 K（先算出剩余键的联合，再映射）
    export type Omit<T, K extends keyof any> = Pick<T, Exclude<keyof T, K>>;

    // 以联合 K 作为键，构造「键 -> 值」的统一类型
    export type Record<K extends keyof any, T> = { [P in K]: T };
}

type _Pick = Expect<Equal<My.Pick<User, 'id' | 'name'>, Pick<User, 'id' | 'name'>>>;
type _Omit = Expect<Equal<My.Omit<User, 'age' | 'tags'>, Omit<User, 'age' | 'tags'>>>;
type _Record = Expect<Equal<My.Record<'a' | 'b', number>, Record<'a' | 'b', number>>>;

/* ===================== 4. 联合类工具：Exclude / Extract / NonNullable ===================== */
namespace My {
    // 联合类型中「可赋值给 U」的成员被剔除（分布式条件类型）
    export type Exclude<T, U> = T extends U ? never : T;

    // 只保留「可赋值给 U」的成员
    export type Extract<T, U> = T extends U ? T : never;

    // 剔除 null 和 undefined
    export type NonNullable<T> = T extends null | undefined ? never : T;
}

type _Exclude = Expect<Equal<My.Exclude<'a' | 'b' | 'c', 'b'>, 'a' | 'c'>>;
type _Extract = Expect<Equal<My.Extract<string | number | boolean, boolean>, boolean>>;
type _NonNullable = Expect<Equal<My.NonNullable<string | null | undefined>, string>>;

/* ===================== 5. 函数类工具：infer 推断 ===================== */
namespace My {
    // 参数列表：用 infer P 把参数元组「抓」出来
    export type Parameters<T extends (...args: any[]) => any> = T extends (...args: infer P) => any
        ? P
        : never;

    // 返回值：用 infer R 把返回类型抓出来
    export type ReturnType<T extends (...args: any[]) => any> = T extends (...args: any) => infer R
        ? R
        : any;

    // 构造函数参数：abstract new 同时兼容抽象类
    export type ConstructorParameters<T extends abstract new (...args: any[]) => any> =
        T extends abstract new (...args: infer P) => any ? P : never;

    // 实例类型：从构造函数推断 new 出来的对象类型
    export type InstanceType<T extends abstract new (...args: any[]) => any> =
        T extends abstract new (...args: any) => infer R ? R : any;

    // this 参数类型：约定 this 位于第一个参数位
    export type ThisParameterType<T> = T extends (this: infer U, ...args: never) => any ? U : unknown;

    // 去掉 this 参数，得到干净的函数类型
    export type OmitThisParameter<T> = unknown extends ThisParameterType<T>
        ? T
        : T extends (...args: infer A) => infer R
          ? (...args: A) => R
          : T;
}

function withThis(this: { name: string }, greeting: string): string {
    return `${greeting}，${this.name}`;
}
class Person {
    constructor(
        public name: string,
        public age: number,
    ) {}
}

type _Parameters = Expect<Equal<My.Parameters<typeof withThis>, [greeting: string]>>;
type _ReturnType = Expect<Equal<My.ReturnType<typeof withThis>, string>>;
type _CtorParams = Expect<Equal<My.ConstructorParameters<typeof Person>, [name: string, age: number]>>;
type _Instance = Expect<Equal<My.InstanceType<typeof Person>, Person>>;
type _ThisParam = Expect<Equal<My.ThisParameterType<typeof withThis>, { name: string }>>;
type _OmitThis = Expect<Equal<My.OmitThisParameter<typeof withThis>, (greeting: string) => string>>;

/* ===================== 6. 异步：Awaited 递归解包 Promise ===================== */
namespace My {
    // 递归剥掉 thenable 的外层，直到拿到裸值
    export type Awaited<T> = T extends null | undefined
        ? T
        : T extends object & { then(onfulfilled: infer F, ...args: any): any }
          ? F extends (value: infer V, ...args: any) => any
              ? Awaited<V>
              : never
          : T;
}

type _Awaited = Expect<Equal<My.Awaited<Promise<Promise<number>>>, number>>;
type _AwaitedValue = Expect<Equal<My.Awaited<string>, string>>;

/* ===================== 7. 进阶：DeepPartial / DeepReadonly ===================== */
namespace My {
    // 深递归可选：函数原样保留，数组逐元素递归，普通对象逐属性递归
    export type DeepPartial<T> = T extends (...args: any[]) => any
        ? T
        : T extends (infer U)[]
          ? DeepPartial<U>[]
          : T extends object
            ? { [K in keyof T]?: DeepPartial<T[K]> }
            : T;

    // 深递归只读
    export type DeepReadonly<T> = T extends (...args: any[]) => any
        ? T
        : T extends (infer U)[]
          ? ReadonlyArray<DeepReadonly<U>>
          : T extends object
            ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
            : T;
}

interface Nested {
    id: number;
    profile: {
        nickname: string;
        settings: {
            theme: string;
        };
    };
    items: { sku: string }[];
}

// 深层属性也应变成可选
const deepPartial: My.DeepPartial<Nested> = { profile: { settings: {} } };
const deepReadonly: My.DeepReadonly<Nested> = {
    id: 1,
    profile: { nickname: 'a', settings: { theme: 'dark' } },
    items: [],
};
// @ts-expect-error 深只读：profile.settings.theme 不允许赋值
deepReadonly.profile.settings.theme = 'light';

/* ===================== 8. 进阶：按键的「可选/必填」与「按值筛选」 ===================== */
namespace My {
    // 只把 K 这些键变成可选，其余保持原样
    export type OptionalByKeys<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;

    // 只把 K 这些键变成必填
    export type RequiredByKeys<T, K extends keyof T> = Omit<T, K> & Required<Pick<T, K>>;

    // 按「值的类型」筛选键（as 键重映射：T[K] 命中 V 就保留键，否则映射为 never 丢弃）
    export type PickByValue<T, V> = {
        [K in keyof T as T[K] extends V ? K : never]: T[K];
    };

    // 按「值的类型」排除键
    export type OmitByValue<T, V> = {
        [K in keyof T as T[K] extends V ? never : K]: T[K];
    };
}

// name 变成可选，其它必填项仍需提供
const optionalName: My.OptionalByKeys<User, 'name'> = {
    id: 1,
    email: 'a@b.com',
    createdAt: new Date(),
    tags: [],
};

// 只挑选 string 类型的键
type StringValueKeys = keyof My.PickByValue<User, string>;
type _PickByValue = Expect<Equal<StringValueKeys, 'name' | 'email'>>;
type _OmitByValue = Expect<Equal<keyof My.OmitByValue<User, string>, 'id' | 'age' | 'createdAt' | 'tags'>>;

/* ===================== 9. 进阶：UnionToIntersection 与 TupleToUnion ===================== */
namespace My {
    // 联合转交叉：利用「函数参数逆变」把联合「挤压」成交叉
    export type UnionToIntersection<U> = (
        U extends any ? (arg: U) => void : never
    ) extends (arg: infer I) => void
        ? I
        : never;

    // 元组转联合：直接用数字索引访问
    export type TupleToUnion<T extends readonly any[]> = T[number];
}

type Merged = My.UnionToIntersection<{ a: number } | { b: string }>;
const merged: Merged = { a: 1, b: 'ok' }; // 必须同时具备两个字段
type _TupleToUnion = Expect<Equal<My.TupleToUnion<['a', 'b', 'c']>, 'a' | 'b' | 'c'>>;

/* ===================== 10. 字符串工具：基于模板字面量递归 ===================== */
// Uppercase / Lowercase / Capitalize / Uncapitalize 由编译器 intrinsic 实现，无法用纯 TS 手写；
// 但可以在它们之上用模板字面量做组合，例如把 FooBarBaz 转成 foo-bar-baz。
type KebabInner<S extends string> = S extends `${infer C}${infer R}`
    ? C extends Lowercase<C>
        ? `${C}${KebabInner<R>}`
        : `-${Lowercase<C>}${KebabInner<R>}`
    : S;

type KebabCase<S extends string> = S extends `${infer F}${infer R}`
    ? `${Lowercase<F>}${KebabInner<R>}`
    : S;

type _Kebab = Expect<Equal<KebabCase<'FooBarBaz'>, 'foo-bar-baz'>>;
type _Kebab2 = Expect<Equal<KebabCase<'UserName'>, 'user-name'>>;

/* ===================== 11. 实战：用这些工具写出好用的函数签名 ===================== */
console.log('========== 实战演示 ==========');

// 11.1 Partial 做「局部更新」
function updateUser(user: User, patch: My.Partial<User>): User {
    return { ...user, ...patch };
}
const baseUser: User = {
    id: 1,
    name: '张三',
    email: 'zhangsan@example.com',
    createdAt: new Date('2024-01-01'),
    tags: ['vip'],
};
const updated = updateUser(baseUser, { name: '张三丰', age: 30 });
console.log('局部更新后：', updated.name, '/', updated.age);

// 11.2 Record 做「键值字典」
const pageTitle: My.Record<'home' | 'about' | 'list', string> = {
    home: '首页',
    about: '关于我们',
    list: '列表页',
};
console.log('字典取值：', pageTitle.list);

// 11.3 Parameters + ReturnType 做「带类型透传的包装函数」
function callWith<T extends (...args: any[]) => any>(fn: T, ...args: My.Parameters<T>): My.ReturnType<T> {
    return fn(...args);
}
const sum = (a: number, b: number): number => a + b;
console.log('透传调用：sum(2, 3) =', callWith(sum, 2, 3));

// 11.4 PickByValue 在运行时配合 Object.entries 筛选
function pickStrings<T extends object>(obj: T): My.PickByValue<T, string> {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(obj)) {
        if (typeof v === 'string') result[k] = v;
    }
    return result as My.PickByValue<T, string>;
}
console.log('只挑字符串字段：', pickStrings(baseUser)); // { name, email }

/* ===================== 12. 小结 ===================== */
console.log('\n========== 小结 ==========');
console.log(`
| 工具                    | 核心手段                          |
| Partial / Required      | 映射类型 + ? / -? 修饰符           |
| Readonly / Mutable      | 映射类型 + readonly / -readonly    |
| Pick / Omit / Record    | 映射类型 + keyof / Exclude         |
| Exclude / Extract       | 分布式条件类型                     |
| NonNullable             | 条件类型剔除 null | undefined      |
| Parameters / ReturnType | 条件类型 + infer 推断              |
| InstanceType / CtorArgs | abstract new + infer               |
| Awaited                 | thenable 结构判断 + 递归           |
| DeepPartial / DeepRO     | 递归 + 函数/数组/对象分支          |
| PickByValue / OmitByValue| as 键重映射                       |
| UnionToIntersection     | 函数参数逆变 + infer               |
| KebabCase               | 模板字面量递归                     |
`);
