// TypeScript 类型守卫（Type Guards）示例
// 类型守卫：在运行时收窄类型，让 TS 在特定分支里把变量类型「缩窄」为更具体的类型。
// 核心：返回值形如 `x is T`（类型谓词）或 `asserts x is T`（断言谓词）。
//
// 编译：tsc（使用同目录 tsconfig.json，开启 --strict）→ 输出到 ./dist
// 运行：node ./dist/type-guards.js

export { }; // 标记为模块，避免与同目录其他文件共享全局作用域

/* ===================== 1. typeof 类型守卫（基本类型） ===================== */
console.log('========== 1. typeof ==========');

function padLeft(value: string, padding: string | number): string {
    // 在 if 块内，padding 被收窄为 number
    if (typeof padding === 'number') {
        return ' '.repeat(padding) + value; // padding: number
    }
    // 这里 padding 被收窄为 string
    return padding + value; // padding: string
}
console.log(padLeft('hi', 3)); // '   hi'
console.log(padLeft('hi', '>> ')); // '>> hi'

// 注意 typeof 的局限：只对基本类型有效，且返回值是固定字符串字面量
// 'string' | 'number' | 'boolean' | 'bigint' | 'symbol' | 'undefined' | 'object' | 'function'
function printType(v: unknown): void {
    if (typeof v === 'string') console.log('字符串：', v.toUpperCase());
    else if (typeof v === 'number') console.log('数字：', v.toFixed(2));
    else if (typeof v === 'function') console.log('函数');
    else console.log('其他类型');
}
printType('abc'); // 字符串： ABC

/* ===================== 2. instanceof 类型守卫（类实例） ===================== */
console.log('\n========== 2. instanceof ==========');

class Dog {
    bark(): void {
        console.log('汪汪');
    }
}
class Cat {
    meow(): void {
        console.log('喵喵');
    }
}

function makeSound(animal: Dog | Cat): void {
    if (animal instanceof Dog) {
        animal.bark(); // animal: Dog
    } else {
        animal.meow(); // animal: Cat（联合类型排除 Dog 后剩 Cat）
    }
}
makeSound(new Dog()); // 汪汪
makeSound(new Cat()); // 喵喵

/* ===================== 3. in 操作符类型守卫（判断属性是否存在） ===================== */
console.log('\n========== 3. in ==========');

interface Admin {
    name: string;
    privileges: string[];
}
interface Employee {
    name: string;
    startDate: Date;
}

function printInfo(person: Admin | Employee): void {
    console.log('姓名：', person.name); // 共有属性，无需守卫
    if ('privileges' in person) {
        // person 被收窄为 Admin
        console.log('权限：', person.privileges);
    }
    if ('startDate' in person) {
        // person 被收窄为 Employee
        console.log('入职：', person.startDate.toISOString());
    }
}
printInfo({ name: '张三', privileges: ['read', 'write'] }); // 姓名：张三 权限：[read, write]
printInfo({ name: '李四', startDate: new Date('2024-01-01') }); // 姓名：李四 入职：2024-01-01T00:00:00.000Z

/* ===================== 4. 字面量判别守卫（可辨识联合 Discriminated Union） ===================== */
console.log('\n========== 4. 可辨识联合 ==========');

// 用一个共同的「判别字段」(kind/type) 区分联合成员
type Shape =
    | { kind: 'circle'; radius: number }
    | { kind: 'square'; size: number }
    | { kind: 'rectangle'; width: number; height: number };

function area(shape: Shape): number {
    switch (shape.kind) {
        case 'circle':
            return Math.PI * shape.radius ** 2; // shape: circle
        case 'square':
            return shape.size ** 2; // shape: square
        case 'rectangle':
            return shape.width * shape.height; // shape: rectangle
        default:
            // 穷尽检查：若 Shape 新增成员忘了处理，这里会报错
            const _exhaustive: never = shape;
            return _exhaustive;
    }
}
console.log('圆面积：', area({ kind: 'circle', radius: 2 }).toFixed(2)); // 12.57
console.log('方面积：', area({ kind: 'square', size: 3 })); // 9

/* ===================== 5. 自定义类型守卫（类型谓词 x is T） ===================== */
console.log('\n========== 5. 自定义类型谓词 ==========');

// 5.1 基本用法：函数返回 `x is T`，TS 信任它并在调用处收窄
interface Fish {
    swim(): void;
}
interface Bird {
    fly(): void;
}

// 关键：返回类型不是 boolean，而是 `pet is Fish`
function isFish(pet: Fish | Bird): pet is Fish {
    return (pet as Fish).swim !== undefined;
}

function move(pet: Fish | Bird): void {
    if (isFish(pet)) {
        pet.swim(); // pet: Fish
    } else {
        pet.fly(); // pet: Bird
    }
}
move({ swim: () => console.log('鱼在游') }); // 鱼在游
move({ fly: () => console.log('鸟在飞') }); // 鸟在飞

// 5.2 真实项目场景：校验后端返回数据结构（运行时 + 编译时双保险）
interface ApiUser {
    id: number;
    name: string;
    email: string;
}

function isApiUser(value: unknown): value is ApiUser {
    // 必须逐一校验字段的存在性与类型，守卫才「诚实」
    return (
        typeof value === 'object' &&
        value !== null &&
        'id' in value &&
        typeof (value as ApiUser).id === 'number' &&
        'name' in value &&
        typeof (value as ApiUser).name === 'string' &&
        'email' in value &&
        typeof (value as ApiUser).email === 'string'
    );
}

function handleResponse(data: unknown): void {
    if (isApiUser(data)) {
        // data 被收窄为 ApiUser，可安全访问字段
        console.log(`用户 ${data.name} <${data.email}>`);
    } else {
        console.log('数据格式不合法');
    }
}
handleResponse({ id: 1, name: '王五', email: 'w@x.com' }); // 用户 王五 <w@x.com>
handleResponse({ id: 'x' }); // 数据格式不合法

/* ===================== 6. 断言函数（asserts x is T） ===================== */
console.log('\n========== 6. asserts 断言函数 ==========');

// 与类型谓词不同：断言函数「不返回」收窄，而是在函数体内抛出异常；
// 调用之后，TS 认为参数已被收窄为 T（因为不抛错就意味着校验通过）。
function assertString(value: unknown): asserts value is string {
    if (typeof value !== 'string') {
        throw new Error('期望 string，实际得到 ' + typeof value);
    }
}

function greet(input: unknown): void {
    assertString(input); // 若不抛错，下面 input 就是 string
    console.log('你好，' + input.toUpperCase());
}
greet('世界'); // 你好，世界
try {
    greet(123); // 抛错
} catch (e) {
    console.log('捕获：', (e as Error).message);
}

/* ===================== 7. 数组类型守卫 ===================== */
console.log('\n========== 7. 数组守卫 ==========');

// Array.isArray 本身就是类型守卫：把 unknown 收窄为 any[]
function firstElement(value: unknown): void {
    if (Array.isArray(value)) {
        console.log('数组长度：', value.length); // value: any[]
    }
}
firstElement([1, 2, 3]); // 数组长度： 3

// 自定义「元素级」守卫 + filter 收窄：从 (T | undefined)[] 得到 T[]
const values: (number | undefined)[] = [1, undefined, 3, undefined, 5];
const nums = values.filter((v): v is number => v !== undefined);
// nums 的类型是 number[]，而不是 (number | undefined)[]
console.log('过滤后：', nums, '总和：', nums.reduce((a, b) => a + b, 0)); // [ 1, 3, 5 ] 9

// 守卫一个数组是否全部为某类型
function isStringArray(value: unknown): value is string[] {
    return Array.isArray(value) && value.every((v) => typeof v === 'string');
}
console.log('["a","b"] 是字符串数组：', isStringArray(['a', 'b'])); // true
console.log('["a",1] 是字符串数组：', isStringArray(['a', 1])); // false

/* ===================== 8. 泛型类型守卫 + 诚实守卫（重要） ===================== */
console.log('\n========== 8. 泛型守卫与诚实性 ==========');

interface Success<T> {
    ok: true;
    data: T;
}
interface Failure {
    ok: false;
    error: string;
}
type Result<T> = Success<T> | Failure;

// 泛型守卫：判定依据（ok === true）与收窄目标（Success<T>）同源 → 诚实
function isSuccess<T>(result: Result<T>): result is Success<T> {
    return result.ok === true;
}

function handleResult(result: Result<number>): void {
    if (isSuccess(result)) {
        console.log('成功，数据：', result.data); // result: Success<number>
    } else {
        console.log('失败：', result.error); // result: Failure
    }
}
handleResult({ ok: true, data: 42 }); // 成功，数据： 42
handleResult({ ok: false, error: 'boom' }); // 失败： boom

// 反例警示（来自真实踩坑）：「类型层谎言」
// 假设守卫实际只校验了 ok===true，但却把类型收窄到 Success<'3'>，
// 而 data 实际是 number —— 调用方在编译期会被允许访问错误字段，运行时才炸。
// 正确做法：守卫的判定依据必须与谓词中的类型同源，不要提供超出实际的静态保证。

/* ===================== 9. 常见陷阱 ===================== */
console.log('\n========== 9. 陷阱提示 ==========');

// 9.1 普通 boolean 返回值不会触发收窄！必须用 `x is T` 谓词
function badIsString(v: unknown): boolean {
    return typeof v === 'string';
}
function demo91(v: unknown): void {
    if (badIsString(v)) {
        // v 仍是 unknown，下面这行在 --strict 下会报错：
        // console.log(v.toUpperCase()); // ❌ v 是 unknown
        console.log('badIsString 不收窄，v 还是 unknown');
    }
}
demo91('x');

// 9.2 用箭头函数写守卫时谓词同样生效
const isNum = (v: unknown): v is number => typeof v === 'number';
const mixed: unknown[] = [1, 'a', 2, 'b'];
console.log('其中的数字：', mixed.filter(isNum)); // [ 1, 2 ]
