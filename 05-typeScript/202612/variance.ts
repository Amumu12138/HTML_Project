// 协变（Covariance）/ 逆变（Contravariance）/ 双向协变（Bivariance）/ 不变（Invariance）
//
// 型变描述的是：当 A 是 B 的子类型时，包装类型 W<A> 与 W<B> 之间是什么关系。
//   协变：W<A> 可以赋给 W<B>        （方向一致，随子类型变化）
//   逆变：W<B> 可以赋给 W<A>        （方向相反）
//   双向协变：两个方向都允许        （TS 方法参数的默认行为，不安全）
//   不变：两个方向都不允许          （既作输入又作输出时）
//
// 关键开关：strictFunctionTypes（--strict 已开启），它让「函数类型属性」的参数位置严格逆变；
// 但「方法简写」的参数位置仍是双向协变 —— 这是本文件第 4 节的重点。
//
// 编译：tsc（使用同目录 tsconfig.json，开启 --strict）→ 输出到 ./dist
// 运行：node ./dist/variance.js

export {}; // 标记为模块，避免与同目录其他文件共享全局作用域

/* ===================== 0. 准备：建立子类型层级 ===================== */
// TypeScript 使用「结构类型」，但这里用 interface 继承更直观地表达 Dog <: Animal
interface Animal {
    name: string;
}
interface Dog extends Animal {
    bark(): void;
}
interface Cat extends Animal {
    meow(): void;
}

const animal: Animal = { name: '动物' };
const dog: Dog = {
    name: '旺财',
    bark() {
        console.log('  汪！');
    },
};
const cat: Cat = {
    name: '喵喵',
    meow() {
        console.log('  喵！');
    },
};

/* ===================== 1. 协变：返回值位置 / 只读结构 ===================== */
console.log('========== 1. 协变 Covariance ==========');

type GetAnimal = () => Animal;

const getDog = (): Dog => dog;

// 返回值是协变的：() => Dog 可以赋给 () => Animal
// 理由：调用方期望拿到 Animal，实际给 Dog（Dog 也是 Animal），安全感成立
const getAnimal: GetAnimal = getDog;
console.log('协变返回：', getAnimal().name); // 旺财

// 只读数组也是安全协变（只能读，不能写，所以不会破坏类型）
const readonlyDogs: readonly Dog[] = [dog];
const readonlyAnimals: readonly Animal[] = readonlyDogs; // OK
console.log('只读数组协变长度：', readonlyAnimals.length); // 1

/* ===================== 2. 数组协变是「不安全」的例外 ===================== */
console.log('\n========== 2. 可变数组协变（不安全） ==========');

const dogs: Dog[] = [dog];
// TS 允许把 Dog[] 赋给 Animal[]（数组协变）
const animals: Animal[] = dogs;

// 但 Animal[] 允许 push 任何 Animal —— 于是猫被塞进了「狗数组」
animals.push(cat);
console.log('dogs 长度被改成：', dogs.length); // 2
console.log('dogs[1].name =', dogs[1].name); // 喵喵（其实是只猫！）

try {
    dogs[1].bark(); // 类型上合法，运行时炸
} catch (e) {
    console.log('运行时错误：', (e as Error).message);
}

/* ===================== 3. 逆变：参数位置 ===================== */
console.log('\n========== 3. 逆变 Contravariance ==========');

type HandleAnimal = (a: Animal) => void;
type HandleDog = (a: Dog) => void;

// 能处理「任意动物」的函数，当然也能处理「狗」→ 可以赋给需要处理狗的类型
const handleAnyAnimal: HandleAnimal = (a) => console.log('  处理动物：', a.name);
const handleDog1: HandleDog = handleAnyAnimal; // OK 逆变
handleDog1(dog); // 处理动物： 旺财

// 反过来：只能处理狗的函数，不能当作「能处理任意动物」来用
const handleOnlyDog = (a: Dog) => a.bark();
// @ts-expect-error 参数逆变：(Dog) => void 不能赋给 (Animal) => void
const handleAnimal2: HandleAnimal = handleOnlyDog;

/* ===================== 4. 双向协变：方法简写 vs 函数属性 ===================== */
console.log('\n========== 4. 双向协变 Bivariance ==========');

const narrowHandler = (a: Dog) => a.bark();

// 4.1 方法简写（method signature）：参数位置是「双向协变」，即使开了 strictFunctionTypes 也允许
interface MethodStyle {
    handle(a: Animal): void; // 简写语法，等价于声明一个方法
}
const m1: MethodStyle = { handle: narrowHandler }; // OK（双向协变）
m1.handle(dog);

// 4.2 函数类型属性（function type property）：参数位置严格逆变，窄类型不兼容
interface PropStyle {
    handle: (a: Animal) => void; // 箭头函数类型语法
}
// @ts-expect-error strictFunctionTypes 下函数属性严格逆变，(Dog) => void 不兼容
const p1: PropStyle = { handle: narrowHandler };

console.log('方法简写允许双向协变，函数属性则严格逆变（见上方 @ts-expect-error）');

/* ===================== 5. 不变：同时作输入与输出 ===================== */
console.log('\n========== 5. 不变 Invariance ==========');

// T 既出现在返回位置（协变），又出现在参数位置（逆变）→ 合并为不变
interface MutableBox<T> {
    get(): T;
    set: (v: T) => void; // 注意用函数属性而非方法，才会严格逆变
}

const dogBox: MutableBox<Dog> = {
    get: () => dog,
    set: (v) => console.log('  存下一只狗：', v.name),
};

// @ts-expect-error 不变：MutableBox<Dog> 不是 MutableBox<Animal> 的子类型
const animalBox: MutableBox<Animal> = dogBox;

// 若去掉 set（只剩 get），它就退化为协变，可以安全赋值
interface ReadonlyBox<T> {
    get(): T;
}
const readonlyDogBox: ReadonlyBox<Dog> = { get: () => dog };
const readonlyAnimalBox: ReadonlyBox<Animal> = readonlyDogBox; // OK 协变
console.log('只读盒子协变：', readonlyAnimalBox.get().name); // 旺财

/* ===================== 6. 类继承中的型变 ===================== */
console.log('\n========== 6. 类继承中的型变 ==========');

class AnimalShelter {
    adopt(): Animal {
        return animal;
    }
}
// 返回值协变：子类方法可以返回更具体的类型
class DogShelter extends AnimalShelter {
    adopt(): Dog {
        return dog;
    }
}
console.log('子类协变返回：', new DogShelter().adopt().name); // 旺财

class BaseHandler {
    handle(a: Animal): void {
        console.log('  Base 处理：', a.name);
    }
}
// 类的方法同样是双向协变：允许子类把参数收窄为 Dog
class DogHandler extends BaseHandler {
    handle(a: Dog): void {
        console.log('  Dog 处理：', a.name);
        a.bark();
    }
}
const base: BaseHandler = new DogHandler(); // 赋值允许（方法双向协变）
base.handle(dog); // Dog 处理： 旺财 / 汪！
// 注意：这也意味着类型系统不再阻止 base.handle(cat) 这类不安全调用

/* ===================== 7. 显式型变标注 in / out（TS 4.7+） ===================== */
console.log('\n========== 7. 显式型变标注 ==========');

// out T：声明 T 只出现在输出位置 → 协变
interface Producer<out T> {
    produce(): T;
}
// in T：声明 T 只出现在输入位置 → 逆变
interface Consumer<in T> {
    consume(v: T): void;
}
// in out T：T 同时出现在输入与输出 → 不变
interface InOut<in out T> {
    get(): T;
    set(v: T): void;
}

const dogProducer: Producer<Dog> = { produce: () => dog };
const animalProducer: Producer<Animal> = dogProducer; // 协变 OK

const animalConsumer: Consumer<Animal> = { consume: (a) => console.log('  消费：', a.name) };
const dogConsumer: Consumer<Dog> = animalConsumer; // 逆变 OK
dogConsumer.consume(dog); // 消费： 旺财

console.log(
    '显式标注：out=协变、in=逆变、in out=不变（编译器会校验标注与实际使用是否一致）',
);

/* ===================== 8. 实战：DOM 事件回调 ===================== */
console.log('\n========== 8. 实战：事件回调逆变 ==========');

// 监听器期望接收到 MouseEvent；我们提供一个参数更「宽」的 (e: Event) 处理器
// 由于参数逆变，这是安全的：Event 能接收所有 MouseEvent
const onElementClick: (e: MouseEvent) => void = (e: Event) => {
    console.log('  收到事件，类型 =', e.type);
};

const fakeMouseEvent = { type: 'click' } as MouseEvent;
onElementClick(fakeMouseEvent); // 收到事件，类型 = click

// 反过来不安全：只接受 MouseEvent 的处理器，不能当作通用 Event 处理器
const narrowEvent = (e: MouseEvent) => console.log('  鼠标事件：', e.type);
// @ts-expect-error 参数逆变：MouseEvent 处理器不能处理任意 Event
const genericEventHandler: (e: Event) => void = narrowEvent;

/* ===================== 9. 小结 ===================== */
console.log('\n========== 9. 小结 ==========');
console.log(`
| 场景                                 | 型变       | 是否安全 |
| 函数返回值、只读数组、get()          | 协变       | 安全     |
| 可变数组 T[]（TS 的例外）            | 协变       | 不安全   |
| 函数类型属性 (a: T) => void          | 逆变       | 安全     |
| 方法简写 handle(a: T): void          | 双向协变   | 不安全   |
| 可变容器（同时 get/set）             | 不变       | 安全     |
| 显式标注 out / in / in out           | 显式声明   | 依声明   |
`);
