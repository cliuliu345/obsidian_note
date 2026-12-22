`noexcept` 是 C++11 引入的关键字，用来表示**一个函数是否允许异常从函数内部传播到外部**。它既涉及异常安全，也会影响编译器优化和 STL 容器的行为。
## **1. 基本用法**

```
void func() noexcept {
    // 承诺异常不会逃出该函数
}
```

`noexcept` 可以接受一个编译期布尔常量：

```
void f1() noexcept;        // 不允许异常逃出
void f2() noexcept(true);  // 等价于 f1
void f3() noexcept(false); // 允许异常传播
void f4();                // 普通函数，允许异常传播
```