// mixins
// 混入
// 用于扩展类的功能
const obj = {
    name: '张三',
    age: 18,
}
// structuredClone 深拷贝对象
const cloneObj = structuredClone(obj) // 深拷贝对象

// 类的混入
class Logger {
    log(msg: string) {
        console.log(msg, 'logger')
    }
}

class Html {
    render(html: string) {
        console.log(html, 'html')
    }
}

class App {
    constructor() {
        console.log('hello world')
    }
}
// 类的混入
type ConstructorType = new (...args: any[]) => any
function pluginMixin<T extends ConstructorType>(target: T) {
    return class extends target {
        // 混入的属性
        private logger: Logger = new Logger()
        private html: Html = new Html()
        // 混入的方法
        constructor(...args: any[]) {
            super(...args)
            this.logger = new Logger()
            this.html = new Html()
        }
        log(msg: string) {
            this.logger.log(msg)
        }
        render(html: string) {
            this.html.render(html)
        }
    }
}

const mixins = pluginMixin(App)
const app = new mixins()
app.log('hello world') // logger
app.render('hello world') // html

