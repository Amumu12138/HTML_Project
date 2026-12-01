// Set / Map / WeakSet / WeakMap 对比示例
// 编译：tsc（使用同目录 tsconfig.json）→ 输出到 ./dist
// 运行：node ./dist/set-map-weak.js

export {}; // 标记为模块，避免与同目录其他文件共享全局作用域

/* ============================== 1. Set ============================== */
// 集合：值唯一，元素可以是任意类型（基本类型或对象引用）。
console.log('========== Set ==========');

// 1.1 基本操作 + 自动去重
const s = new Set<number>([1, 2, 2, 3, 3, 3]);
console.log('初始 Set：', [...s]); // [ 1, 2, 3 ]
console.log('size：', s.size); // 3

s.add(4).add(4); // 链式调用，重复 add 无效
console.log('add 后：', [...s]); // [ 1, 2, 3, 4 ]
console.log('has(3)：', s.has(3)); // true
s.delete(2);
console.log('delete(2) 后：', [...s]); // [ 1, 3, 4 ]

// 1.2 对象作为元素：按引用去重，不是按值
const objA = { id: 1 };
const objB = { id: 1 };
const sObj = new Set([objA, objB]);
console.log('两个内容相同的对象：size =', sObj.size); // 2（引用不同）
console.log('has(objA)：', sObj.has(objA)); // true
console.log('has({id:1})：', sObj.has({ id: 1 })); // false（新引用）

// 1.3 迭代：插入顺序
console.log('forEach 迭代：');
s.forEach((v) => console.log('  ', v));

// 1.4 常见集合运算：并集 / 交集 / 差集
const a = new Set([1, 2, 3, 4]);
const b = new Set([3, 4, 5, 6]);
const union = new Set([...a, ...b]);
const intersect = new Set([...a].filter((x) => b.has(x)));
const diff = new Set([...a].filter((x) => !b.has(x)));
console.log('并集：', [...union]); // [ 1, 2, 3, 4, 5, 6 ]
console.log('交集：', [...intersect]); // [ 3, 4 ]
console.log('差集 a-b：', [...diff]); // [ 1, 2 ]

// 1.5 数组去重 + 保持基本类型值的唯一性
const dedup = [...new Set([1, 1, 'a', 'a', true, true])];
console.log('数组去重：', dedup); // [ 1, 'a', true ]

s.clear();
console.log('clear 后 size：', s.size); // 0

/* ============================== 2. Map ============================== */
// 字典：键值对，键可以是任意类型（不只是字符串/Symbol）。
console.log('\n========== Map ==========');

const m = new Map<string, number>();
m.set('one', 1).set('two', 2).set('three', 3); // 链式
console.log('get("two")：', m.get('two')); // 2
console.log('has("four")：', m.has('four')); // false
console.log('size：', m.size); // 3
m.delete('one');
console.log('delete 后 entries：', [...m.entries()]); // [ [ 'two', 2 ], [ 'three', 3 ] ]

// 2.1 键可以是任意类型：对象、函数、NaN
const keyObj = { name: '张三' };
const keyFn = () => 'hi';
const mAny = new Map<any, string>([
    [keyObj, '对象作键'],
    [keyFn, '函数作键'],
    [NaN, 'NaN 作键'], // NaN === NaN 在 Map 中视为相等（与 Set 一致）
]);
console.log('对象作键取值：', mAny.get(keyObj)); // 对象作键
console.log('函数作键取值：', mAny.get(keyFn)); // 函数作键
console.log('NaN 作键取值：', mAny.get(NaN)); // NaN 作键
console.log('Map 中 NaN===NaN：', mAny.has(NaN)); // true

// 2.2 迭代：插入顺序，解构 [key, value]
console.log('for...of 迭代：');
for (const [k, v] of m) {
    console.log(`  ${k} -> ${v}`);
}
console.log('keys：', [...m.keys()]); // [ 'two', 'three' ]
console.log('values：', [...m.values()]); // [ 2, 3 ]

// 2.3 与普通对象的区别：键类型、插入顺序、size、可迭代
const obj = { one: 1 } as Record<string, number>;
obj['two'] = 2;
console.log('Object.keys 顺序（数字键会被排序）：', Object.keys({ 2: 'b', 1: 'a' })); // [ '1', '2' ]
console.log('Map 保持插入顺序：', [...new Map([['2', 'b'], ['1', 'a']]).keys()]); // [ '2', '1' ]

// 2.4 与数组互转
const arr = [
    ['x', 10],
    ['y', 20],
] as [string, number][];
const m2 = new Map(arr);
console.log('数组转 Map：', m2.get('x')); // 10
console.log('Map 转数组：', [...m2]); // [ [ 'x', 10 ], [ 'y', 20 ] ]

/* ============================== 3. WeakSet ============================== */
// 弱集合：只能存放对象引用；引用是「弱」的——
// 若某对象除了 WeakSet 之外没有其他引用，GC 可回收它，WeakSet 不会阻止回收。
// 因此 WeakSet 不可迭代、没有 size、没有 clear（你无法在不持有引用的情况下枚举）。
console.log('\n========== WeakSet ==========');

// 3.1 只能存对象
const ws = new WeakSet<object>();
const o1 = { v: 1 };
const o2 = { v: 2 };
ws.add(o1).add(o2);
console.log('has(o1)：', ws.has(o1)); // true
ws.delete(o1);
console.log('has(o1)  after delete：', ws.has(o1)); // false

// 3.2 典型用途：给对象打「标记」，且不阻止对象被回收
// 场景：记录「已处理过的节点」，处理完节点即可被 GC，无需手动从集合移除
const processed = new WeakSet<object>();
function markProcessed(node: object): void {
    processed.add(node);
}
function isProcessed(node: object): boolean {
    return processed.has(node);
}
let node: object | null = { id: 100 };
markProcessed(node);
console.log('node 是否已处理：', isProcessed(node)); // true
node = null; // node 失去外部引用，WeakSet 中的对应项会被 GC 自动清理，不会内存泄漏

/* ============================== 4. WeakMap ============================== */
// 弱字典：键必须是对象；键的引用是「弱」的——
// 当键对象除了 WeakMap 外无其他引用时，GC 可回收该键值对。
// 同样不可迭代、没有 size、没有 clear。
console.log('\n========== WeakMap ==========');

// 4.1 基本操作
const wm = new WeakMap<object, string>();
const key1 = { id: 1 };
const key2 = { id: 2 };
wm.set(key1, '数据A').set(key2, '数据B');
console.log('get(key1)：', wm.get(key1)); // 数据A
console.log('has(key2)：', wm.has(key2)); // true
wm.delete(key1);
console.log('has(key1) after delete：', wm.has(key1)); // false

// 4.2 典型用途：给对象附加「私有数据 / 元数据」，对象回收时数据自动回收
// 这是 WeakMap 最经典的用法——替代私有字段，且天然支持跨实例隔离。
const privateData = new WeakMap<object, { salary: number }>();
class Employee {
    constructor(name: string, salary: number) {
        privateData.set(this, { salary });
        this.name = name;
    }
    name: string;
    getSalary(): number {
        // this 一旦被回收，privateData 里的条目也随之消失
        return privateData.get(this)!.salary;
    }
}
const emp = new Employee('李四', 50000);
console.log(`${emp.name} 的薪资：`, emp.getSalary()); // 李四 的薪资： 50000
// 外部无法直接拿到 privateData，真正「私有」

/* ============================== 5. 对比总结 ============================== */
console.log('\n========== 对比 ==========');
console.log(`
| 特性          | Set     | Map      | WeakSet | WeakMap |
| 键/值         | 值唯一  | 键值对   | 对象值  | 对象键  |
| 引用强度      | 强      | 强       | 弱      | 弱(键)  |
| 可迭代        | 是      | 是       | 否      | 否      |
| 有 size       | 是      | 是       | 否      | 否      |
| 有 clear      | 是      | 是       | 否      | 否      |
| 键可为基本类型| —       | 是       | —       | 否(须对象)
`);
