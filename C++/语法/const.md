---
最近学习日期: 2026-12-21
掌握状态: 熟悉
最近复习日期: 2026-12-24
复习日期: 2026-12-31
复习次数: 1
复习间隔: 7
---
`const` 是一个类型限定符，主要用于表示**只读**，限制程序通过某个变量、指针或引用修改数据。
## const 修饰普通变量

```
const int a = 10;
int const b = 20;
```

这两种写法完全等价。

```
a = 30;  // 编译错误
```

`const` 修饰的普通变量不能在初始化后被重新赋值。
## **const 修饰指针**

主要分为三种情况。
![[Pasted image 20261218154130.png]]
![[Pasted image 20261218154140.png]]
![[Pasted image 20261218154220.png]]
### **1. 常量指针**

```
int a = 10, b = 20;
const int* p = &a;

*p = 30;  // 错误
p = &b;   // 正确
a = 30;   // 正确
```

指针可以改变指向，但不能通过该指针修改指向的数据。数据本身不一定是常量。

### **2. 指针常量**

```
int a = 10, b = 20;
int* const p = &a;

*p = 30;  // 正确
p = &b;   // 错误
```

指针本身是常量，不能改变指向，但可以修改指向的数据。

### **3. 指向常量的指针常量**

```
int a = 10, b = 20;
const int* const p = &a;

*p = 30;  // 错误
p = &b;   // 错误
```
## **const 修饰引用**

```
int a = 10;
const int& ref = a;

ref = 20;  // 错误
a = 20;    // 正确
```

常量引用不能用于修改所引用的对象，但对象本身如果不是常量，仍然可以通过其他方式修改。

另外，常量引用可以绑定临时对象：

```
int& r1 = 10;        // 错误
const int& r2 = 10;  // 正确
```
## **const 修饰函数参数**

实际开发中经常使用常量引用传参。

```
void print(const std::string& str) {
    std::cout << str << std::endl;
}
```

这样写有两个好处：

- 使用引用，避免不必要的对象拷贝。
    
- 使用 `const`，防止函数内部意外修改传入的对象。
    

三种传参方式对比：

| 参数形式              | 是否拷贝对象 | 能否通过参数修改原对象 |
| ----------------- | ------ | ----------- |
| `string s`        | 通常需要   | 否           |
| `string& s`       | 否      | 能           |
| `const string& s` | 否      | 否           |

对于较大的对象，如果函数只需要读取数据，通常推荐使用 `const T&`。
## **const 修饰类的成员函数**

在类中，可以在成员函数的参数列表后面加上 `const`。

```
class Person {
private:
    int age = 18;

public:
    int getAge() const {
        return age;
    }

    void setAge(int a) {
        age = a;
    }
};
```

`getAge()` 是一个常成员函数。

常成员函数不能直接修改对象的普通非静态成员变量，也不能通过 `this` 调用非 const 成员函数。

```
void test() const {
    age = 20;  // 错误
}
```

对于常量对象：

```
const Person p;

p.getAge();    // 正确
p.setAge(20);  // 错误
```

常量对象只能调用其 const 限定的非静态成员函数。

### **[[mutable]] 关键字**

如果希望某个成员变量在常成员函数中也可以修改，可以使用 `mutable`。

```
class Test {
private:
    mutable int count = 0;

public:
    void visit() const {
        count++;  // 正确
    }
};
```

常用于访问次数统计、缓存等场景。
## **const 和 constexpr 的区别**

`const` 强调只读，`constexpr` 声明的变量则必须能够在编译期完成常量初始化。

```
int n;
std::cin >> n;

const int a = n;      // 正确
constexpr int b = n;  // 错误

constexpr int c = 10; // 正确
```

因此，`const` 变量不一定是编译期常量。

## **const 对象**

假设我们定义一个类：

```
class CameraConfig
{
private:
    int exposure_ = 100;

public:
    void setExposure(int exposure)
    {
        exposure_ = exposure;
    }

    int getExposure() const
    {
        return exposure_;
    }
};
```

创建一个普通对象：

```
CameraConfig config;

config.setExposure(200);
config.getExposure();
```

两个函数都可以调用。

但如果创建的是常量对象：

```
const CameraConfig config;
```

那么：

```
config.getExposure();  // 正确

config.setExposure(200);  // 编译错误
```

原因是常量对象只能调用其常量成员函数（以及不依赖对象的静态成员函数等）。

这个特性在实际工程中非常有用，因为我们可以明确区分某个模块是读取配置，还是需要修改配置。
## **为什么类的成员函数需要正确使用 const？**

看下面的教学示例：

```
class CameraConfig
{
private:
    int exposure_ = 100;

public:
    int getExposure()
    {
        return exposure_;
    }
};
```

注意，这里的 `getExposure()` 没有添加 `const`。

现在编写一个普通函数：

```
void printConfig(const CameraConfig& config)
{
    std::cout << config.getExposure() << '\n';
}
```

这段代码无法通过编译。

为什么？

因为 `printConfig()` 接收到的是 `CameraConfig` 的常量引用，但 `getExposure()` 被声明为普通成员函数。

即使 `getExposure()` 的函数体实际上没有修改任何数据，编译器仍然不能允许这样调用。

解决方法：

```
int getExposure() const
{
    return exposure_;
}
```

所以在编写类时，我们应该养成一个习惯：

**对于只读取对象状态、不需要修改普通成员变量的成员函数，尽量声明为 const。**







