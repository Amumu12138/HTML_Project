// namespace命名空间
/**
 * 定义: namespace 命名空间是一种特殊的类型,它可以用来组织代码
 * 原理: namespace 命名空间是一种特殊的类型,它可以用来组织代码
 * 使用场景: 1. 命名空间可以用来组织代码 2. 命名空间可以用来组织代码
 * 语法: namespace 命名空间名 {
 *     // 命名空间的代码
 * }
 */
namespace MyNamespace {
    export function fn() {
        console.log('hello world')
    }
}
MyNamespace.fn() // hello world 

// 命名空间多层嵌套
namespace MyNamespace2 {
    export namespace MyNamespace3 {
        export function fn() {
            console.log('hello hello world')
        }
    }
}
MyNamespace2.MyNamespace3.fn() // hello hello world




