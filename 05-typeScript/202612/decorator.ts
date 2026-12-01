// 装饰器模式（Decorator Pattern）
// 结构型设计模式：在不修改原类、不使用继承的前提下，运行时动态地给对象叠加额外职责。
// 注意：这里实现的是 GoF 设计模式（对象组合），不是 TypeScript 的 @decorator 语法特性。
//
// 编译运行：tsc decorator.ts --target es2020 --lib es2020,dom --strict --skipLibCheck --outDir /tmp/decorator && node /tmp/decorator/decorator.js
// （skipLibCheck 用于跳过声明文件检查，规避本地 typescript 与 lib.dom.d.ts 的版本不匹配）

export {}; // 标记为模块，避免与同目录其他文件共享全局作用域

/* ---------------- 1. 抽象组件：定义被装饰对象的公共接口 ---------------- */
interface Beverage {
    /** 描述，叠加配料时不断拼接 */
    desc(): string;
    /** 价格，单位：元 */
    cost(): number;
}

/* ---------------- 2. 具体组件：被装饰的原始对象 ---------------- */
class SimpleCoffee implements Beverage {
    desc(): string {
        return '原味咖啡';
    }
    cost(): number {
        return 12;
    }
}

class HouseBlend implements Beverage {
    desc(): string {
        return '招牌综合咖啡';
    }
    cost(): number {
        return 18;
    }
}

/* ---------------- 3. 抽象装饰器：实现组件接口，并持有一个被包装的组件 ---------------- */
// 关键点：装饰器与被装饰对象实现同一个接口（Beverage），
// 因此装饰器可以层层嵌套，对外表现得像一个普通 Beverage。
abstract class BeverageDecorator implements Beverage {
    // 被包装的对象，可以是具体组件，也可以是另一个装饰器
    protected constructor(protected beverage: Beverage) { }

    // 默认委托给被包装对象，子类按需扩展
    desc(): string {
        return this.beverage.desc();
    }
    cost(): number {
        return this.beverage.cost();
    }
}

/* ---------------- 4. 具体装饰器：在委托基础上叠加行为 ---------------- */
class Milk extends BeverageDecorator {
    constructor(beverage: Beverage) {
        super(beverage);
    }
    desc(): string {
        return `${this.beverage.desc()} + 牛奶`;
    }
    cost(): number {
        return this.beverage.cost() + 3;
    }
}

class Sugar extends BeverageDecorator {
    constructor(beverage: Beverage) {
        super(beverage);
    }
    desc(): string {
        return `${this.beverage.desc()} + 糖`;
    }
    cost(): number {
        return this.beverage.cost() + 1;
    }
}

class Whip extends BeverageDecorator {
    constructor(beverage: Beverage) {
        super(beverage);
    }
    desc(): string {
        return `${this.beverage.desc()} + 奶油`;
    }
    cost(): number {
        return this.beverage.cost() + 4;
    }
}

/* ---------------- 5. 一个可复用的辅助函数：任意叠加配料 ---------------- */
// 用 reduce 把一串装饰器工厂依次套到基础饮料上，避免深层 new 嵌套
function decorate(base: Beverage, ...factories: Array<(b: Beverage) => Beverage>): Beverage {
    return factories.reduce((acc, factory) => factory(acc), base);
}

/* ============================== 演示 ============================== */

function print(label: string, b: Beverage): void {
    console.log(`${label}：${b.desc()} = ¥${b.cost()}`);
}

// 5.1 裸咖啡，不装饰
print('原味      ', new SimpleCoffee());
// 原味      ：原味咖啡 = ¥12

// 5.2 手动层层嵌套：顺序由内到外
print('加奶+糖   ', new Sugar(new Milk(new SimpleCoffee())));
// 加奶+糖   ：原味咖啡 + 牛奶 + 糖 = ¥16

// 5.3 用辅助函数叠加，可读性更好
const fancy = decorate(
    new HouseBlend(),
    (b) => new Milk(b),
    (b) => new Sugar(b),
    (b) => new Whip(b),
    (b) => new Whip(b), // 装饰器可重复叠加（双份奶油）
);
print('招牌全料  ', fancy);
// 招牌全料  ：招牌综合咖啡 + 牛奶 + 糖 + 奶油 + 奶油 = ¥30

// 5.4 同一套装饰逻辑可复用到任意基础饮料上（开闭原则：对扩展开放）
const another = decorate(new SimpleCoffee(), (b) => new Whip(b));
print('原味+奶油 ', another);
// 原味+奶油 ：原味咖啡 + 奶油 = ¥16
