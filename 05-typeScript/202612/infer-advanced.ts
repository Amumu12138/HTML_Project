// TypeScript 进阶：infer 类型推断
//
// infer 只能出现在条件类型的 extends 子句里，作用是「先占位、后推断」：
//   T extends SomeShape<infer U> ? 使用U : 兜底
// 它是所有类型级编程（React 类型、路由类型、ORM 类型）的底层能力。
//
// 编译：tsc（使用同目录 tsconfig.json，开启 --strict）→ 输出到 ./dist
// 运行：node ./dist/infer-advanced.js

export { }; // 标记为模块，避免与同目录其他文件共享全局作用域

// 编译期断言工具：不等价就编译失败
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2
    ? true
    : false;
type Expect<T extends true> = T;

/* ===================== 1. 基础：在结构里占位捕获 ===================== */
// 注意：infer 不能写在函数体/类型别名之外，必须紧跟 extends 条件类型

// 1.1 解包 Promise
type UnwrapPromise<T> = T extends Promise<infer U> ? U : T;

// 1.2 取数组元素类型
type ElementOf<T> = T extends (infer U)[] ? U : never;

// 1.3 取函数返回类型
type ReturnOf<T> = T extends (...args: any[]) => infer R ? R : never;

// 1.4 取对象某个属性的类型
type PropType<T, K extends keyof T> = T[K]; // 索引访问即可，不需要 infer

type _1 = Expect<Equal<UnwrapPromise<Promise<number>>, number>>;
type _2 = Expect<Equal<UnwrapPromise<string>, string>>;
type _3 = Expect<Equal<ElementOf<string[]>, string>>;
type _4 = Expect<Equal<ReturnOf<() => boolean>, boolean>>;

/* ===================== 2. 多个 infer：同时捕获多个位置 ===================== */
// 2.1 元组首尾
type First<T extends any[]> = T extends [infer F, ...any[]] ? F : never;
type Last<T extends any[]> = T extends [...any[], infer L] ? L : never;

// 2.2 交换函数前两个参数
type SwapArgs<F> = F extends (a: infer A, b: infer B) => infer R ? (a: B, b: A) => R : never;

// 2.3 同时拿参数与返回值
type Signature<F> = F extends (...args: infer A) => infer R ? { args: A; result: R } : never;

type _5 = Expect<Equal<First<[1, 2, 3]>, 1>>;
type _6 = Expect<Equal<Last<[1, 2, 3]>, 3>>;
type _7 = Expect<Equal<SwapArgs<(a: string, b: number) => void>, (a: number, b: string) => void>>;
type _8 = Expect<Equal<Signature<(x: string) => number>, { args: [x: string]; result: number }>>;

/* ===================== 3. infer 约束（TS 4.7+） ===================== */
// 语法：infer U extends 某类型，只有满足约束才会推断成功，否则整个条件走 false 分支

// 3.1 数字字符串转数字字面量类型
type StrToNum<S> = S extends `${infer N extends number}` ? N : never;

// 3.2 只接受 string 类型的属性值
type NameOf<T> = T extends { name: infer N extends string } ? N : never;

// 3.3 用约束推断做「联合过滤」：只留下可转成数字的字符串成员
// 注意：对象里的数字键在 keyof 中本身就是 0 | 1（数字字面量），不是字符串，
// 所以这里过滤的是「字符串字面量联合」，而不是对象键。
type NumericStrings<T> = T extends `${infer N extends number}` ? N : never;

type _9 = Expect<Equal<StrToNum<'42'>, 42>>;
type _10 = Expect<Equal<StrToNum<'abc'>, never>>;
type _11 = Expect<Equal<NameOf<{ name: 'tom'; age: 1 }>, 'tom'>>;
type _12 = Expect<Equal<NumericStrings<'a' | '1' | 'b' | '2'>, 1 | 2>>;

/* ===================== 4. 可变元组：...infer Rest 递归 ===================== */
// TS 4.0 起支持变长元组推断，这是写「类型级递归」的关键

// 4.1 反转元组：取出头，递归剩余，最后拼回去
type Reverse<T extends any[]> = T extends [infer H, ...infer R] ? [...Reverse<R>, H] : [];

// 4.2 字符串分割：按分隔符切成元组
type Split<S extends string, Sep extends string> = S extends `${infer H}${Sep}${infer R}`
    ? [H, ...Split<R, Sep>]
    : S extends ''
    ? []
    : [S];

// 4.3 深度拍平数组
type DeepFlatten<T> = T extends (infer U)[] ? DeepFlatten<U> : T;

type _13 = Expect<Equal<Reverse<[1, 2, 3]>, [3, 2, 1]>>;
type _14 = Expect<Equal<Split<'a,b,c', ','>, ['a', 'b', 'c']>>;
type _15 = Expect<Equal<DeepFlatten<number[][][]>, number>>;

/* ===================== 5. infer 出现在「逆变」参数位置 ===================== */
// 同一个 infer：
//   - 在返回类型（协变位置）推断 → 联合类型
//   - 在参数类型（逆变位置）推断 → 交叉类型
// 且注意「分布式条件类型」：裸类型参数会逐成员分发，[T] extends [...] 可以阻止分发

// 5.1 分布式：联合中的每个函数分别推断，结果再合并为联合
type ReturnOfDist<T> = T extends (...args: any[]) => infer R ? R : never;

// 5.2 非分布式（用元组包裹）：联合函数在参数位置推断 → 交叉
type ParamOfNonDist<T> = [T] extends [(arg: infer P) => any] ? P : never;

// 5.3 经典用法：联合转交叉（依赖参数位置推断出交叉）
type UnionToIntersection<U> = (U extends any ? (k: U) => void : never) extends (k: infer I) => void
    ? I
    : never;

type _16 = Expect<Equal<ReturnOfDist<(() => string) | (() => number)>, string | number>>;
type _17 = Expect<Equal<ParamOfNonDist<((a: string) => any) | ((a: number) => any)>, never>>; // string & number = never
type _18 = Expect<Equal<UnionToIntersection<{ a: 1 } | { b: 2 }>, { a: 1 } & { b: 2 }>>;

/* ===================== 6. 模板字面量 + infer：解析路由参数 ===================== */
// 这是 infer 最实用的场景之一：把 '/user/:id/posts/:postId' 解析成 { id: string; postId: string }

type PathParams<S extends string> = S extends `${string}/:${infer Param}/${infer Rest}`
    ? { [K in Param | keyof PathParams<`/${Rest}`>]: string }
    : S extends `${string}/:${infer Param}`
    ? { [K in Param]: string }
    : {};

// 用赋值验证（映射类型与字面量对象在 Equal 下可能不等，赋值最稳妥）
const params1: PathParams<'/user/:id/posts/:postId'> = { id: '42', postId: '100' };
const params2: PathParams<'/article/:slug'> = { slug: 'hello' };
const params3: PathParams<'/static'> = {};

// 提取嵌套字段：Tag 里包住的类型
type UnwrapTag<T> = T extends { tag: infer V } ? V : never;
type _19 = Expect<Equal<UnwrapTag<{ tag: { ok: true } }>, { ok: true }>>;

/* ===================== 7. 递归 infer：深度解包嵌套结构 ===================== */
// 7.1 深度解包 Promise（递归到非 Promise）
type DeepAwaited<T> = T extends Promise<infer U> ? DeepAwaited<U> : T;
type _20 = Expect<Equal<DeepAwaited<Promise<Promise<Promise<number>>>>, number>>;

// 7.2 递归提取对象中所有函数的返回类型
type FunctionNames<T> = {
    [K in keyof T as T[K] extends (...args: any[]) => any ? K : never]: K;
};
type ReturnTypesOf<T> = {
    [K in keyof T as T[K] extends (...args: any[]) => any ? K : never]: T[K] extends (
        ...args: any[]
    ) => infer R
    ? R
    : never;
};

interface Api {
    id: number;
    getUser(): { name: string };
    getCount(): number;
}
type _21 = Expect<Equal<keyof FunctionNames<Api>, 'getUser' | 'getCount'>>;
type _22 = Expect<Equal<ReturnTypesOf<Api>, { getUser: { name: string }; getCount: number }>>;

/* ===================== 8. 实战：提取第 N 个参数 ===================== */
type NthParam<F, N extends number> = F extends (...args: infer P) => any
    ? N extends keyof P
    ? P[N]
    : never
    : never;

type _23 = Expect<Equal<NthParam<(a: string, b: number) => void, 0>, string>>;
type _24 = Expect<Equal<NthParam<(a: string, b: number) => void, 1>, number>>;

/* ===================== 9. 陷阱与注意事项 ===================== */
// 9.1 infer 只能出现在 extends 子句内，不能写成 type X = infer T（语法错误）
// 9.2 递归深度限制：TS 默认实例化深度约 50 层，过深的类型级递归会报
//     "Type instantiation is excessively deep and possibly infinite"
// 9.3 裸类型参数会「分布式」，需要整体比较时用 [T] extends [U] 包一层
type Dist<T> = T extends string ? 'str' : 'other';
type _25 = Expect<Equal<Dist<string | number>, 'str' | 'other'>>; // 分布后：'str' | 'other'
// 9.4 infer 位置决定「联合 or 交叉」，见第 5 节

/* ===================== 10. 运行时配合演示 ===================== */
console.log('========== 运行时演示 ==========');

/**
 * 运行时实现路由匹配，返回类型由 PathParams 推导 —— 类型与运行时保持同一套规则
 */
function matchRoute<S extends string>(pattern: S, path: string): PathParams<S> | null {
    const keys: string[] = [];
    const regexSrc = pattern.replace(/:([^/]+)/g, (_m, key: string) => {
        keys.push(key);
        return '([^/]+)';
    });
    const matched = new RegExp(`^${regexSrc}$`).exec(path);
    if (!matched) return null;

    const params: Record<string, string> = {};
    keys.forEach((key, i) => {
        params[key] = matched[i + 1];
    });
    return params as PathParams<S>;
}

const routeParams = matchRoute('/user/:id/posts/:postId', '/user/42/posts/100');
console.log('路由参数：', routeParams); // { id: '42', postId: '100' }
console.log('参数 id 的类型是 string：', typeof routeParams?.id); // string

// 用 Split 同样的规则做运行时切分，验证类型与运行时一致
function splitString<S extends string, Sep extends string>(input: S, sep: Sep): Split<S, Sep> {
    return input.split(sep) as Split<S, Sep>;
}
console.log('分割结果：', splitString('a,b,c', ',')); // [ 'a', 'b', 'c' ]

// 运行时「深度拍平」，与 DeepFlatten 对应
function deepFlatten(arr: any[]): any[] {
    return arr.reduce((acc, item) => acc.concat(Array.isArray(item) ? deepFlatten(item) : item), []);
}
const flattened: DeepFlatten<number[][][]>[] = [1, 2, 3];
console.log('拍平示例：', deepFlatten([[1, [2]], [3]])); // [1, 2, 3]

/* ===================== 11. 小结 ===================== */
console.log('\n========== 小结 ==========');
console.log(`
| 用法                                   | 说明                              |
| T extends Promise<infer U>             | 从结构里捕获类型                  |
| [infer F, ...infer R]                  | 可变元组：递归处理序列            |
| infer N extends number                 | 带约束推断（4.7+），不满足走 false |
| T extends (...args:infer A)=>infer R   | 协变位→联合；参数位→交叉          |
| \${infer H}\${Sep}\${infer R}            | 模板字面量解析（路由/事件名）     |
| [T] extends [U]                        | 关闭分布式，整体比较              |
`);
