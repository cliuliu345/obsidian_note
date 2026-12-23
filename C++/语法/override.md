---
复习日期: 2026-12-24
首次学习日期: 2026-12-23
最近学习日期: 2026-12-23
---
在 C++ 中，`override` 是 C++11 引入的一个关键字，用于修饰派生类的成员函数，明确表示该函数要**重写（覆盖）基类的虚函数**，并让编译器检查重写是否正确。

## **1. 基本用法**

```
class Base {
public:
    virtual void show() {
        cout << "Base" << endl;
    }
};

class Derived : public Base {
public:
    void show() override {
        cout << "Derived" << endl;
    }
};
```

调用：

```
Derived d;
Base* p = &d;
p->show();
```

输出：

```
Derived
```

由于 `show()` 是虚函数，因此这里会根据对象的实际类型调用派生类的函数，这就是运行时多态。
## **2. 为什么要使用 override？**

即使不写 `override`，只要符合虚函数重写的条件，也可以实现多态。

但是，`override` 可以防止无意中写错函数签名。

例如：

```
class Base {
public:
    virtual void show(int x) {}
};

class Derived : public Base {
public:
    void show(double x) {}
};
```

这里因为参数类型不同，派生类并没有重写基类的虚函数，但是编译器不一定会报错。

如果加上 `override`：

```
class Derived : public Base {
public:
    void show(double x) override {}  // 编译错误
};
```

编译器就会发现问题。

**所以，override 的主要作用是编译期检查，而不是实现多态。**
## **3. 使用 override 的条件**

- 基类中存在对应的虚函数。
    
- 函数名相同。
    
- 参数列表相同。
    
- `const`、引用限定符等保持一致。
    
- 返回类型相同，或者满足协变返回类型的规则。

特别注意 `const`：

```
class Base {
public:
    virtual void show() const {}
};

class Derived : public Base {
public:
    void show() override {}  // 错误：缺少 const
};
```

正确写法：

```
void show() const override {}
```

## **4. virtual 和 override 的区别**

|对比|virtual|override|
|---|---|---|
|主要作用|声明虚函数|检查虚函数重写|
|常用位置|基类|派生类|
|是否实现动态绑定|是|本身不负责|
|是否检查重写正确性|不专门检查|是|

派生类重写虚函数时，不需要再次写 `virtual`，因为虚函数的性质会被继承。

```
virtual void show() override {}  // 正确，但 virtual 冗余

void show() override {}          // 推荐写法
```

## **5. 重写、重载和隐藏的区别**

|概念|英文|特点|
|---|---|---|
|重写|Override|派生类重写基类虚函数|
|重载|Overload|同一作用域内，函数名相同，参数列表不同|
|隐藏|Hiding|派生类的同名成员隐藏基类成员的名字|

## **6. override 和 final 搭配使用**

```
class Derived : public Base {
public:
    void show() override final {}
};
```

- `override`：保证当前函数正确重写了基类虚函数。
    
- `final`：禁止后续派生类再次重写该虚函数。
    

**一句话记忆：**`virtual` **声明虚函数，**`override` **保证正确重写，**`final` **禁止继续重写。**

















