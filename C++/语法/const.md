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
