// declare 导出模块
// declare 是"环境声明"(ambient declaration)：只能声明类型，不能包含函数实现
declare module 'declare' {
    export function fn(): void
    export function fn2(): void
    // 接口
    export interface I {
        a: number
        b: string
    }
    // 类：环境声明中同样不能有实现体，构造函数只写签名
    export class C {
        constructor()
    }
    // 枚举
    export enum E {
        A = 1,
        B = 2,
    }
}