---
掌握状态: 模糊
最近复习日期: 2026-12-24
复习日期: 2026-12-27
复习次数: 1
复习间隔: 3
---
**禁止隐式类型转换，防止编译器在不知不觉中帮你转换类型**
## **不使用 explicit**

来看一个简单的例子：

```
class Person {
public:
    int age;

    Person(int a) : age(a) {}
};

int main() {
    Person p1(18);    // 正常构造
    Person p2 = 18;   // 也可以通过编译
}
```

为什么 `Person p2 = 18;` 可以通过编译？

因为编译器发现可以通过 `Person(int)` 将 `int` 隐式转换成 `Person` 对象。

这种行为称为**隐式类型转换（implicit conversion）**。

## **使用 explicit**

在构造函数前面加上 `explicit`：

```
class Person {
public:
    int age;

    explicit Person(int a) : age(a) {}
};

int main() {
    Person p1(18);           // 正确
    Person p2 = 18;          // 错误
    Person p3 = Person(18);  // 正确
    Person p4{18};           // 正确
}
```

加上 `explicit` 后，编译器不再允许通过这个构造函数进行隐式转换，你必须主动、明确地构造对象。
## **为什么需要 explicit？**

例如，我们定义了一个函数：

```
void printAge(Person p) {
    std::cout << p.age << std::endl;
}
```

如果构造函数没有 `explicit`：

```
printAge(18);  // 合法，编译器自动将 18 转换成 Person
```

但是，这个函数明明需要的是一个 `Person` 对象，我们却传入了一个 `int`，这可能不是程序员的本意。

加上 `explicit` 后：

```
printAge(18);          // 错误
printAge(Person(18));  // 正确
```

这样可以避免意外的类型转换，提高代码的安全性和可读性。
## **explicit 使用前后对比**

|写法|不加 explicit|加 explicit|
|---|---|---|
|`Person p(18);`|✅|✅|
|`Person p = 18;`|✅|❌|
|`Person p{18};`|✅|✅|
|`Person p = {18};`|✅|❌|
|`printAge(18);`|✅|❌|
|`printAge(Person(18));`|✅|✅|
## **explicit 也可以修饰类型转换运算符**

从 C++11 开始，`explicit` 还可以用于类型转换运算符。

```
class Test {
public:
    explicit operator int() const {
        return 100;
    }
};

int main() {
    Test t;

    int a = t;                    // 错误
    int b = static_cast<int>(t);  // 正确
}
```

同样，它禁止隐式转换，但允许显式转换。
## **什么时候应该使用 explicit？**

通常建议对不希望发生隐式类型转换的构造函数加上 `explicit`，尤其是能够接收单个实参的构造函数。

```
class String {
public:
    explicit String(int size);
};
```

这样就能避免把一个普通整数意外转换成字符串对象。

**一句话：**

`explicit` 就是告诉编译器：不要替我偷偷转换类型，只有我明确要求转换时，才允许转换。