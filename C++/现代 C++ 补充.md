---
复习日期: 2026-12-27
首次学习日期: 2026-12-21
最近学习日期: 2026-12-25
掌握状态: 模糊
最近复习日期: 2026-12-24
复习次数: 1
复习间隔: 3
---
# **第一阶段：const 的深入理解** [[const]] [[mutable]]

编写一个简单的相机配置管理类。

这是与视觉质检项目相关的教学示例，暂时不涉及真实相机驱动。

创建 `day07_const.cpp`：

```
#include <iostream>
#include <string>

class CameraConfig
{
private:
    std::string deviceName_ = "Camera-01";

    int exposure_ = 100;

    int gain_ = 20;

public:
    // 修改曝光参数
    void setExposure(int exposure)
    {
        exposure_ = exposure;
    }

    // 修改增益参数
    void setGain(int gain)
    {
        gain_ = gain;
    }

    // 获取设备名称
    const std::string& getDeviceName() const
    {
        return deviceName_;
    }

    // 获取曝光参数
    int getExposure() const
    {
        return exposure_;
    }

    // 获取增益参数
    int getGain() const
    {
        return gain_;
    }
};

// 输出相机配置
void printConfig(const CameraConfig& config)
{
    std::cout << "Device: "
              << config.getDeviceName() << '\n';

    std::cout << "Exposure: "
              << config.getExposure() << '\n';

    std::cout << "Gain: "
              << config.getGain() << '\n';
}

int main()
{
    CameraConfig config;

    config.setExposure(200);
    config.setGain(30);

    printConfig(config);

    return 0;
}
```

编译运行：

```
g++ -std=c++17 -Wall -Wextra day07_const.cpp -o day07_const

./day07_const
```

预期输出：

```
Device: Camera-01
Exposure: 200
Gain: 30
```
这里同时出现了两个 `const`，但它们的含义不同。
![[Pasted image 20261221114728.png]]
第一个 `const`：

```
const std::string&
```

表示返回一个常量引用，外部不能通过这个引用修改设备名称。

第二个 `const`：

```
getDeviceName() const
```

表示这个成员函数不能直接修改对象的普通成员变量。

这样设计既避免了字符串复制，又限制了不必要的修改。

不过返回的引用依赖于原对象的生命周期。`config` 被销毁之后，不能再使用指向其成员的引用。

# **第二阶段：左值、右值与右值引用**
## **一、什么是左值和右值？**

可以先简单地理解为：

- **左值**：具有明确身份，可以持续访问的对象。
    
- **右值**：通常是临时对象、字面量或者即将被移动的对象。

```
int a = 10;
int b = 20;
int c = a + b;
```

|表达式|类型|
|---|---|
|`a`|左值|
|`b`|左值|
|`c`|左值|
|`10`|右值|
|`a + b`|右值|

通常，能取地址的表达式是左值，但这不是绝对的判断标准。

另外，左值不一定能被赋值，例如 `const int a = 10;` 中的 `a` 依然是左值。
## **二、左值和右值引用**

### **1. 左值引用** `&`

给已有对象起一个别名。

```
int a = 10;
int& ref = a;

ref = 20;
cout << a;  // 20
```

普通左值引用不能绑定右值：

```
int& ref = 10;  // 错误
```

但是常量左值引用可以绑定右值：

```
const int& ref = 10;  // 正确
```

### **2. 右值引用** `&&`

C++11 引入了右值引用，允许我们引用右值。

```
int&& ref = 10;

ref = 20;
cout << ref;  // 20
```

|引用类型|绑定左值|绑定右值|
|---|---|---|
|`int&`|✅|❌|
|`const int&`|✅|✅|
|`int&&`|❌|✅|
## **三、最大的用途：移动语义**

假设有一个对象，内部管理了一块很大的堆内存。

如果采用拷贝的方式，就需要重新申请内存，再复制其中的数据。

如果原对象已经不需要这些资源了，就可以直接转移资源的所有权。
![[Pasted image 20261221160800.png]]
例如：

```
vector<int> a(1000000, 1);

// 拷贝
vector<int> b = a;

// 移动
vector<int> c = std::move(a);
```

- 拷贝：需要复制 100 万个整数，时间复杂度为 O(n)。
    
- 移动：直接接管 `a` 的底层内存，时间复杂度为 O(1)。

移动后的 `a` 仍然是有效对象，但不能依赖它原来的内容。
## **四、区分拷贝构造和移动构造**

右值引用可以让编译器判断应该使用哪一种构造函数。

```
class Test {
public:
    Test() {}

    // 拷贝构造
    Test(const Test& other) {
        cout << "拷贝构造" << endl;
    }

    // 移动构造
    Test(Test&& other) noexcept {
        cout << "移动构造" << endl;
    }
};

int main() {
    Test a;

    Test b = a;             // 拷贝构造
    Test c = std::move(a);  // 移动构造
}
```

这里 `a` 是左值，而 `std::move(a)` 是右值表达式，因此匹配了不同的构造函数。

需要注意，`std::move` **本身不会触发移动构造，它只是将左值转换为右值，让编译器在构造对象时优先匹配移动构造函数。**
![[Pasted image 20261221161004.png]]
### `std::move` **并不会主动调用移动构造**

例如：

```
Test a;

std::move(a);  // 不会调用移动构造

Test&& r = std::move(a);  // 也不会调用移动构造

Test b(std::move(a));  // 才会调用移动构造
```

前两种情况都没有构造新的 `Test` 对象。

对于这里的 `a`，`std::move(a)` 实际上相当于：

```
static_cast<Test&&>(a)
```

它只是进行类型转换，没有真正转移任何资源。
### **真正的移动需要在移动构造函数中实现**

比如一个管理堆内存的类：

```
class Test {
public:
    int* data;

    Test(int value) {
        data = new int(value);
    }

    // 移动构造
    Test(Test&& other) noexcept {
        data = other.data;     // 接管资源
        other.data = nullptr;  // 原对象放弃资源
    }

    ~Test() {
        delete data;
    }
};
```

使用：

```
Test a(100);
Test b(std::move(a));
```

这时才真正实现了资源的转移。

- `b.data` 接管了 `a` 原来管理的内存。
    
- `a.data` 被设为 `nullptr`，避免重复释放内存。
    
- 整个过程不需要重新申请堆内存和复制数据。
### **如果没有移动构造函数呢？**

```
class Test {
public:
    Test() {}

    Test(const Test& other) {
        cout << "拷贝构造" << endl;
    }
};

Test a;
Test b(std::move(a));  // 调用拷贝构造
```

因为 `const Test&` 也可以绑定右值，所以这里仍然可以执行拷贝构造。

这也说明了 `std::move` 并不保证一定发生移动。

**总结：**`std::move` **负责转换值类别，编译器负责选择构造函数，移动构造函数负责真正转移资源。**

==🟡一句话==: std::move` 将左值转换为右值，使编译器通过重载决议优先选择移动构造函数，从而实现资源转移，避免不必要的拷贝。

## **五、函数重载**

利用左值和右值，可以针对不同情况执行不同的操作。

```
void func(int& x) {
    cout << "左值" << endl;
}

void func(int&& x) {
    cout << "右值" << endl;
}

int main() {
    int a = 10;

    func(a);             // 左值
    func(10);            // 右值
    func(a + 1);         // 右值
    func(std::move(a));  // 右值
}
```

这样，当函数接收到临时对象时，就有机会直接利用它的资源，而不是进行不必要的拷贝。
这个例子仅仅说明了**左值和右值可以作为函数重载的区分依据**，并没有体现右值引用在资源转移、减少拷贝方面的实际作用。
如果换成下面的例子会更合适：

```
vector<string> vec;

// 接收左值，执行拷贝
void add(const string& str) {
    vec.push_back(str);
}

// 接收右值，执行移动
void add(string&& str) {
    vec.push_back(std::move(str));
}

int main() {
    string s = "Hello World";

    add(s);                // 拷贝，保留 s 的内容
    add(string("Hello"));  // 移动临时对象的资源
    add(std::move(s));     // 主动允许转移 s 的资源
}
```
这里就体现了右值引用的实际价值：

[[push_back()#**和左值、右值有关**]]

- **传入左值**：调用拷贝版本，保留原对象的内容。
    
- **传入右值**：调用移动版本，允许接管原对象的资源，减少不必要的拷贝。
移动后：

- `vec[0]`：获得原来 `s` 的字符串内容。
    
- `s`：对象仍然存在，通常变为空字符串，但标准不保证一定为空。

你仍然可以重新使用 `s`：

```
s = "Hello";  // 合法
```

注意，`string` 的移动不一定涉及堆内存转移，例如短字符串优化的情况。

另外，右值引用版本内部必须使用 `std::move(str)`，因为有名字的右值引用 `str` 作为表达式是左值。

**总结：函数重载是手段，区分对象是否可以被移动是目的，减少不必要的资源拷贝是收益。**[[1]]

## **名右值引用是左值**

观察下面的代码：

```
int&& ref = 100;
```

`ref` 的声明类型是 `int&&`，但是表达式 `ref` 本身是左值。

这句话初学时很容易觉得矛盾。

我们通过函数重载理解。

定义两个函数：

```
void test(int& value)
{
    std::cout << "Left value\n";
}

void test(int&& value)
{
    std::cout << "Right value\n";
}
```

分别调用：

```
int a = 10;

test(a);

test(100);
```

输出：

```
Left value
Right value
```

这个很好理解，因为 `a` 是左值，`100` 是右值。

接下来：

```
int&& ref = 200;

test(ref);
```

输出却是：

```
Left value
```

因为 `ref` 是一个有名称的引用变量，通过表达式 `ref` 可以持续访问它绑定的对象。

甚至可以这样写：

```
int* p = &ref;
```

因此需要区分两个概念：

- **声明类型**：`ref` 的类型是 `int&&`。
    
- **表达式值类别**：直接使用 `ref` 时，它是左值。
    

这部分知识将在移动构造函数中再次使用。

### **为什么 C++ 要这样设计？**

主要是为了防止对象的资源被意外移动。

假设：

```
void func(string&& s) {
    string a = s;             // 拷贝
    string b = std::move(s);  // 移动
}
```

虽然 `s` 的声明类型是 `string&&`，但是在函数内部，表达式 `s` 是左值。

如果 `s` 本身也是右值，那么每次用它初始化其他字符串时，都可能触发移动操作，导致它的资源被意外转移。

将 `s` 设计为左值，就可以让程序员主动决定什么时候转移资源。

## **完整实验：观察函数重载**

创建 `day07_reference.cpp`：

```
#include <iostream>
#include <utility>

void test(int& value)
{
    std::cout << "Left value: " << value << '\n';
}

void test(int&& value)
{
    std::cout << "Right value: " << value << '\n';
}

int main()
{
    int a = 10;

    // 1. 传入左值
    test(a);

    // 2. 传入右值
    test(100);

    // 3. 定义右值引用
    int&& ref = 200;

    // 4. 具名右值引用表达式是左值
    test(ref);

    // 5. 使用 std::move
    test(std::move(ref));

    // 6. 将普通左值转换为右值类别
    test(std::move(a));

    std::cout << "a = " << a << '\n';

    return 0;
}
```

编译运行：

```
g++ -std=c++17 -Wall -Wextra day07_reference.cpp -o day07_reference

./day07_reference
```

预期输出：

```
Left value: 10
Right value: 100
Left value: 200
Right value: 200
Right value: 10
a = 10
```

最后一行为什么仍然输出 `a = 10`？

因为我们只是使用 `std::move(a)` 改变了表达式的值类别，随后调用的 `test()` 也仅仅读取了数据进行了打印，并没有修改 `a`,更没有进行资源转移.

```
vector<int> a = {1, 2, 3};

vector<int>&& b = std::move(a);  // 仅绑定引用，没有移动资源

vector<int> c = std::move(a);    // 调用移动构造，转移资源
```

**所以，资源转移并不是右值引用自动完成的，而是移动构造函数内部的代码实现的。** `std::move` 只是让编译器能够选择这个移动构造函数。
## **联系 上一节 的质检项目**

之前注册回调时编写的代码:
```
using Callback = std::function<void(int)>;
Callback callback_;
```
```
void setCallback(Callback cb)
{
    callback_ = std::move(cb);
}
```

当时我们只是知道，使用 `std::move` 可以避免不必要的复制。

现在可以进一步理解：

```
cb
```

虽然它是一个函数参数，但它是具名对象，因此表达式 `cb` 是左值。

```
std::move(cb)
```

将其转换为右值类别，使得赋值操作可以匹配 `std::function` 的移动赋值运算符。

而这句：````````
```
callback_ = std::move(cb);
```

真正执行资源转移的是 `std::function` 的移动赋值操作[[2]]，而不是 `std::move` 本身。

这就是我们之前的代码与今天知识的联系。

目前暂时不用修改 Day 6 的工程，等掌握拷贝构造和移动构造后，再对它进行优化。
### **为什么要使用** `std::move`**？**

假设不使用 `std::move`：

```
void setCallback(Callback cb)
{
    callback_ = cb;  // 拷贝赋值
}
```

因为 `cb` 是左值，所以会调用 `std::function` 的拷贝赋值运算符[[2]]。

而使用 `std::move`：

```
void setCallback(Callback cb)
{
    callback_ = std::move(cb);  // 移动赋值
}
```

因为 `std::move(cb)` 是右值，所以会调用 `std::function` 的移动赋值运算符[[2]]。
![[Pasted image 20261221173053.png]]
### 为什么可以放心移动 `cb`**？**

因为 `cb` 是一个局部形参，函数执行结束后，它就会被销毁。

```
void setCallback(Callback cb)
{
    callback_ = std::move(cb);
}   // cb 生命周期结束
```

既然 `cb` 马上就要被销毁，而且之后也不再使用它的原有内容，那就没必要再拷贝一份。

直接将它管理的回调资源交给 `callback_` 即可。

注意，如果调用者传入的是一个左值回调对象，由于这里采用值传递，进入函数之前仍然会发生一次拷贝。移动的是局部形参 `cb` 的资源。

`std::function` **的移动赋值运算符是 C++ 标准库已经实现好的**，从 C++11 开始就支持。

只需要包含头文件：

```
#include <functional>
#include <utility>
```

就可以直接使用：

```
callback_ = std::move(cb);
```

不需要自己编写移动赋值运算符。

类似地，`std::vector`、`std::string` 等标准库类型也已经实现了移动构造函数和移动赋值运算符。

如果是自己编写的类，则可以根据资源管理的需要自行实现，也可以在满足条件时由编译器自动生成。

### **与之前 vector 例子的区别**   [[push_back()#**和左值、右值有关**]]

```
vector<int> b = std::move(a);  // 移动构造
```
```
callback_ = std::move(cb);   // 移动赋值
```

| 操作           | 调用的函数   |
| ------------ | ------- |
| 创建新对象并移动资源   | 移动构造函数  |
| 给已有对象赋值并移动资源 | 移动赋值运算符 |

这里的 `callback_` 已经存在了，所以调用的是移动赋值运算符，而不是移动构造函数。

**一句话总结：由于局部参数** `cb` **在函数结束后就会被销毁，因此使用** `std::move` **让** `callback_` **通过移动赋值接管其回调资源，避免不必要的拷贝。**

- **再举例两个函数重载**
定义两个函数：

```
void print(std::string& str);

void print(std::string&& str);
```

要求第一个函数输出 `Left:` 和字符串内容，第二个函数输出 `Right:` 和字符串内容。

使用以下代码进行测试：

```
std::string name = "Camera";

print(name);

print(std::string("Inspection"));

print(std::move(name));
```

预期输出：

```
Left: Camera
Right: Inspection
Right: Camera
```
为什么第二个是右值？

因为第二个调用：

```
print(std::string("Inspection"));
```

其中的 `std::string("Inspection")` **直接创建了一个临时对象，它是纯右值（prvalue）**，因此匹配右值引用版本：

```
void print(std::string&& str);
```

对比下面两种写法。

### **第一种：创建具名对象**

```
std::string name = "Camera";

print(name);
```

`name` 是一个具有明确身份、可以反复访问的对象，因此表达式 `name` 是左值。

### **第二种：直接创建临时对象**

```
print(std::string("Inspection"));
```

没有定义变量来保存这个 `string` 对象，而是直接构造一个临时对象传入函数。

这条语句执行结束后，临时对象就会被销毁，因此可以放心利用它的资源。

### **三种调用对比**

|调用方式|值类别|原因|
|---|---|---|
|`print(name)`|左值|通过变量名访问已有对象|
|`print(std::string("Inspection"))`|纯右值|直接创建临时对象|
|`print(std::move(name))`|将亡值|主动将左值转换为右值|

**第二种本身就是右值，所以不需要使用** `std::move`**。**

另外，调用右值引用版本的 `print` 并不会自动转移资源。如果函数内部只是打印字符串，那么就没有发生实际的移动操作。

`std::move(name)` **本身不会改变** `name` **的内容，只会改变表达式的值类别。因为函数内部只是打印，没有进行资源转移，所以 `name` 不受影响。

但是，如果执行：

```
std::string other = std::move(name);
```

就会调用 `std::string` 的移动构造函数，此时才会发生实际的移动，`name` 的内容**可能**发生变化。

**记住：**`std::move` **只是允许移动，是否真正移动取决于后续执行的操作。**

- **一个对象右值传递过去之后，用&&接收，拥有对这个对象的什么权**？

用 `&&` 接收右值，意味着函数获得了对该对象的**访问权、修改权，以及移动其资源所有权的机会，但没有自动获得资源的所有权。**
所有权：负责管理资源的生命周期 **所有权不仅代表对资源的控制，更代表管理和释放资源的责任。**
```
void test(std::string&& str)
{
    std::cout << str;            // 访问对象
    str = "Hello";               // 修改对象
    std::string s = std::move(str); // 转移资源
}

int main()
{
    std::string name = "Camera";
    test(std::move(name));
}
```

这里的 `str` 仍然是 `name` 的别名。

|能力|左值引用 `T&`|右值引用 `T&&`|
|---|---|---|
|访问原对象|可以|可以|
|修改原对象|可以|可以|
|主动移动原对象的资源|可以|可以|
|表达调用者允许移动资源的意图|通常不是|是|
|自动获得资源所有权|否|否|

实际上，左值引用也可以通过 `std::move` 转移资源，但这可能违背调用者希望保留原对象内容的意图。

**所以，右值引用的核心含义不是获得了某种特殊权限，而是调用者告诉函数：你可以按需转移这个对象的资源，不必保留它原来的内容。**

- 那左值引用能允许你移动资源吗？

能。**普通左值引用** `T&` **同样可以通过** `std::move` **转移原对象的资源。**

例如：

```c++
void test(std::vector<int>& ref)
{
    std::vector<int> b = std::move(ref);

}
int main()
{
    std::vector<int> a = {1, 2, 3};
    /*	对于这里的 `a`，相当于：static_cast<std::vector<int>&&>(a);
	    仅仅将左值表达式转换成右值表达式，没有修改 `a`，也没有转移资源。
	    谁真正转移了资源？：std::vector<int> b = std::move(a);
		`vector` 内部已经实现了两种构造函数：
		vector(const vector& other);  // 拷贝构造
		vector(vector&& other);       // 移动构造
		由于 `std::move(a)` 是右值，编译器选择移动构造函数。*/
    test(a);
}
```

这里虽然使用左值引用接收 `a`，但函数内部仍然可以调用移动构造函数，转移 `a` 的资源。

## **那为什么还需要右值引用？**

因为两者表达的编程意图不同。

```
void test(std::vector<int>& ref);
```

通常表示：我允许你访问和修改原对象，但不一定希望你转移它的资源。

```
void test(std::vector<int>&& ref);
```

通常表示：我允许你按需转移原对象的资源。

|能力|`T&`|`T&&`|
|---|---|---|
|读取对象|✅|✅|
|修改对象|✅|✅|
|通过 `std::move` 转移资源|✅|✅|
|明确表达允许移动的意图|❌|✅|
|直接绑定临时对象|❌|✅|

**左值引用和右值引用在资源操作能力上并没有本质区别，区别主要在于绑定的值类别，以及通过函数接口表达的移动意图。**

注意：这种移动意图是一种编程约定，并不是编译器强制实施的权限控制。

- 那所以所以&&和&本质上并没什么区别吗?
**从引用对象、访问对象和修改对象的角度来看，`&` 和 `&&` 没有太大区别,它们都是原对象的别名。**
但从 C++ 的类型系统和移动语义来看，两者有重要区别。

|特性|左值引用 `T&`|右值引用 `T&&`|
|---|---|---|
|访问原对象|可以|可以|
|修改原对象|可以|可以|
|直接绑定左值|可以|不可以|
|直接绑定右值|不可以|可以|
|通过 `std::move` 实现资源转移|可以|可以|
|表达允许移动资源的意图|不明确|明确|
## **原理思考题（重点）**

观察下面的代码：

```
int a = 10;

int&& ref = std::move(a);

ref = 50;

std::cout << a << '\n';
```

请回答：

1. 最终输出的是 `10` 还是 `50`？
    
2. `ref` 引用的是 `a` 本身，还是一个新的整数副本？
    
3. `std::move(a)` 有没有创建一个新的整数对象？
    
4. 如果直接将 `ref` 作为表达式使用，它属于左值还是右值？

1.50 2.a本身 3.没有 
4.左值:
### **`ref`的声明类型是右值引用**

```
int&& ref = std::move(a);
```

`&&` 决定了 `ref` 能够绑定右值表达式。

但绑定完成后，`ref` 就是 `a` 的别名。
![[Pasted image 20261221205536.png]]
### **`ref` 作为表达式是左值**

当你直接使用 `ref` 时：

```
ref = 50;       // 修改对象
int* p = &ref;  // 获取对象地址
int& r = ref;   // 绑定左值引用
```

这些都是合法的，因为表达式 `ref` 指代一个具有明确身份、可以反复访问的对象。

### **左值性质有什么实际影响？**

看函数重载：

```
void test(int& value) {
    std::cout << "左值";
}

void test(int&& value) {
    std::cout << "右值";
}
```

```
int a = 10;
int&& ref = std::move(a);

test(ref);             // 输出：左值
test(std::move(ref));  // 输出：右值
```

虽然 `ref` 的声明类型是 `int&&`，但直接使用 `ref` 时，编译器会将其视为左值表达式。

### **为什么这样设计？**

**绑定右值引用之后，程序员可能还需要反复使用该对象，因此 C++ 将具名右值引用表达式视为左值，避免在后续使用时意外触发移动操作；当确实需要移动资源时，再显式使用** `std::move`**。

|表达式|值类别|
|---|---|
|`a`|左值|
|`std::move(a)`|右值|
|`ref`|左值|
|`std::move(ref)`|右值|

**一句话总结：**`&&` **决定引用如何绑定对象，而** `ref` **作为具名表达式属于左值，决定了后续使用它时如何匹配函数重载。**

# **第三阶段：拷贝构造、拷贝赋值与深浅拷贝**

## **拷贝构造函数**

假设我们已经定义了一个类：

```
class CameraConfig
{
private:
    int exposure_;

public:
    CameraConfig(int exposure)
        : exposure_(exposure)
    {
    }
};
```

创建对象：

```
CameraConfig config1(100);
```

这里调用的是普通构造函数。

现在使用已有对象初始化另一个新对象：

```
CameraConfig config2 = config1;
```

这里调用的就是**拷贝构造函数（Copy Constructor）**。

拷贝构造函数的常见形式：

```
类名(const 类名& other);
```

例如：

```
CameraConfig(const CameraConfig& other)
{
    exposure_ = other.exposure_;
}
```

或者使用成员初始化列表：

```
CameraConfig(const CameraConfig& other)
    : exposure_(other.exposure_)
{
}
```

推荐第二种写法，因为它直接初始化成员，而不是先默认初始化再赋值。

### **为什么参数是 const 引用？**

```
const CameraConfig& other
```

包含两个重要设计：

- 使用 `&`，避免在传递原对象时又进行一次对象拷贝。
    
- 使用 `const`，限制通过该引用修改原对象，同时能够接收 const 对象。
    

假如拷贝时需要修改原对象，就不符合普通拷贝的设计目的。
## **完整实验：观察拷贝构造函数**

创建 `day07_copy.cpp`：

```
#include <iostream>

class CameraConfig
{
private:
    int exposure_;

public:
    // 普通构造函数
    CameraConfig(int exposure)
        : exposure_(exposure)
    {
        std::cout << "Constructor\n";
    }

    // 拷贝构造函数
    CameraConfig(const CameraConfig& other)
        : exposure_(other.exposure_)
    {
        std::cout << "Copy constructor\n";
    }

    void setExposure(int exposure)
    {
        exposure_ = exposure;
    }

    int getExposure() const
    {
        return exposure_;
    }

    ~CameraConfig()
    {
        std::cout << "Destructor\n";
    }
};

int main()
{
    CameraConfig config1(100);

    CameraConfig config2 = config1;

    config2.setExposure(200);

    std::cout << "config1: "
              << config1.getExposure() << '\n';

    std::cout << "config2: "
              << config2.getExposure() << '\n';

    return 0;
}
```

编译运行：

```
g++ -std=c++17 -Wall -Wextra day07_copy.cpp -o day07_copy

./day07_copy
```

预期输出：

```
Constructor
Copy constructor
config1: 100
config2: 200
Destructor
Destructor
```

下面三种写法，在本例中都会调用拷贝构造函数：

```
CameraConfig config2 = config1;

CameraConfig config3(config1);

CameraConfig config4{config1};
```

它们的共同点是：**使用一个已有对象初始化一个新对象。**
## **拷贝赋值运算符**

注意下面两种代码的区别。

第一种：

```
CameraConfig config1(100);

CameraConfig config2 = config1;
```

第二种：

```
CameraConfig config1(100);
CameraConfig config2(200);

config2 = config1;
```

虽然两种都出现了等号，但调用的函数不同。
![[Pasted image 20261222121723.png]]

拷贝赋值运算符的常见形式：

```
CameraConfig& operator=(const CameraConfig& other)
{
    exposure_ = other.exposure_;

    return *this;
}
```

这里出现了运算符重载 `operator=`。

可以把它暂时理解为一个特殊的成员函数，当两个对象执行赋值操作时，编译器会选择合适的赋值运算符。

例如：

```
config2 = config1;
```

在这里相当于：

```
config2.operator=(config1);
```

### **为什么返回 *this？**

之前学习过的 `this` 指针吗？

```
this
```

指向当前对象。

```
*this
```

表示当前对象本身。

返回当前对象的引用，可以支持连续赋值：

```
config3 = config2 = config1;
```

也避免了为了返回结果而额外复制对象。
### **自我赋值检查**

拷贝赋值中经常看到：

```
if (this != &other)
{
    exposure_ = other.exposure_;
}

return *this;
```

这是为了处理：

```
config1 = config1;
```

对于只有整数成员的简单对象，自我赋值检查不是必需的。

但是对于拥有动态内存的类，这个问题就必须认真处理，后面会实际看到原因。
## **修改上一个实验**

在刚才的 `CameraConfig` 类的 `public` 部分中加入：

```
CameraConfig& operator=(const CameraConfig& other)
{
    std::cout << "Copy assignment\n";

    if (this != &other)
    {
        exposure_ = other.exposure_;
    }

    return *this;
}
```

然后将 `main()` 修改为：

```
int main()
{
    CameraConfig config1(100);

    CameraConfig config2 = config1;

    CameraConfig config3(300);

    config3 = config1;

    return 0;
}
```

预期输出：

```
Constructor
Copy constructor
Constructor
Copy assignment
Destructor
Destructor
Destructor
```

最重要的区别总结：

|对比项|拷贝构造|拷贝赋值|
|---|---|---|
|目标对象是否已经存在|否|是|
|作用|初始化新对象|更新已有对象|
|函数名称|`CameraConfig()`|`operator=()`|
|是否具有返回类型|否|通常返回对象引用|
|示例|`CameraConfig b = a;`|`b = a;`|

**不要根据有没有等号判断，而要根据目标对象是否正在初始化进行判断。**
## **编译器默认提供的拷贝操作**

你可能发现，之前 Day 6 的 `InspectionRecord` 结构体并没有编写拷贝构造函数，却依然能够进行拷贝。

```
InspectionRecord r1 = {1, "A", true, 120};

InspectionRecord r2 = r1;
```

这是因为对于满足条件的类和结构体，编译器可以隐式生成拷贝构造函数和拷贝赋值运算符。

这些默认拷贝操作会对成员逐个进行相应的拷贝。

例如：

```
struct InspectionRecord
{
    int id;
    std::string product;
    bool ok;
    int duration;
};
```

其中：

- `int` 成员复制数值。
    
- `bool` 成员复制布尔值。
    
- `std::string` 成员调用自身的拷贝操作。
    

因此这个结构体不需要我们手动编写拷贝构造函数。

但是，当类中使用裸指针管理动态内存时，默认拷贝就可能出现问题。

这就引出了浅拷贝和深拷贝。
## **浅拷贝及其存在的问题（重点）**

接下来我们设计一个 `ImageBuffer` 类，用来模拟视觉质检项目中的图像缓冲区。

真实的图像数据可能拥有数百万个像素。为了便于学习，我们只模拟几个像素。

先编写一个简单的类：

```
#include <cstddef>

class ImageBuffer
{
private:
    std::size_t size_;
    unsigned char* data_;

public:
    ImageBuffer(std::size_t size)
        : size_(size),
          data_(new unsigned char[size]{})
    {
    }

    ~ImageBuffer()
    {
        delete[] data_;
    }
};
```

这段代码应该不难理解：

- `size_` 保存缓冲区大小。
    
- `data_` 保存动态分配的内存地址。
    
- 构造函数负责申请内存，并将元素初始化为零。
    
- 析构函数负责释放内存。
    

这就是 Day 5 学过的 RAII 思想。

现在假设执行：

```
ImageBuffer a(4);

ImageBuffer b = a;
```

由于我们没有自定义拷贝构造函数，编译器生成的拷贝操作会复制 `size_` 和 `data_`。

但问题是，`data_` 是一个指针。

复制指针只会复制其地址，而不会复制地址对应的内存数据。
![[Pasted image 20261222123033.png]]
这种只复制指针，不复制指针所指向的数据的方式，就是这里讨论的**浅拷贝（Shallow Copy）**。

### **问题一：修改一个对象会影响另一个对象**

例如：

```
a.data_[0] = 100;
```

如果能够通过成员函数完成这个修改，那么 `b` 访问同一块内存时，也会看到 100。

因为两个指针指向的是同一个数据缓冲区。

### **问题二：重复释放内存**

这是更严重的问题。

当对象 `b` 被销毁时：

```
delete[] data_;
```

原来的缓冲区被释放。

当对象 `a` 随后被销毁时：

```
delete[] data_;
```

同一块内存又被释放了一次。
![[Pasted image 20261222123100.png]]
重复释放内存属于未定义行为，可能导致程序崩溃或破坏内存管理结构。
## **深拷贝：如何解决浅拷贝的问题？**

既然默认拷贝只复制指针，那么我们就自己定义拷贝构造函数。

让新的对象：

1. 获取原对象的数据大小。
    
2. 申请一块属于自己的内存。
    
3. 将原对象的所有数据复制到新内存。

这就是**深拷贝（Deep Copy）**。

```
ImageBuffer(const ImageBuffer& other)
    : size_(other.size_),
      data_(new unsigned char[other.size_])
{
    for (std::size_t i = 0; i < size_; ++i)
    {
        data_[i] = other.data_[i];
    }
}
```

请注意，关键是这行代码：

```
data_(new unsigned char[other.size_])
```

我们没有直接复制 `other.data_` 的指针值，而是重新申请了一块内存。

之后通过循环复制所有像素。

经过深拷贝之后，两个 `ImageBuffer` 对象各自拥有独立的内存，可以分别修改和释放。
## **深拷贝的拷贝赋值**

现在拷贝构造的问题已经解决。

但拷贝赋值仍然需要处理。

```
ImageBuffer a(4);

ImageBuffer b(8);

b = a;
```

注意，`b` 已经拥有一块大小为 8 的内存。

如果直接给它重新分配内存：

```
data_ = new unsigned char[other.size_];
```

那么原来的内存地址就会丢失，导致内存泄漏。

因此，我们需要完成以下步骤：

1. 判断是否属于自我赋值。
    
2. 申请新的内存缓冲区。
    
3. 将原对象的数据复制到新缓冲区。
    
4. 释放当前对象原有的缓冲区。
    
5. 更新当前对象的指针和大小。
    
6. 返回当前对象的引用。
    

对应代码：

```
ImageBuffer& operator=(const ImageBuffer& other)
{
    // 1. 检查自我赋值
    if (this == &other)
    {
        return *this;
    }

    // 2. 申请新的内存
    auto newData = new unsigned char[other.size_];

    // 3. 复制数据
    for (std::size_t i = 0; i < other.size_; ++i)
    {
        newData[i] = other.data_[i];
    }

    // 4. 释放旧内存
    delete[] data_;

    // 5. 更新成员变量
    data_ = newData;
    size_ = other.size_;

    // 6. 返回当前对象
    return *this;
}
```

### **为什么先申请新内存，再释放旧内存？**

如果 `new` 申请内存失败，它可能抛出异常。

此时，原对象的内存仍然没有被释放，因此原对象仍然有效。

这是一种更稳妥的资源管理方式。

### **为什么检查自我赋值？**

例如：

```
a = a;
```

如果某个拷贝赋值实现没有考虑自我赋值，直接释放原内存后再读取 `other.data_`，就可能读取已经释放的内存。

在当前先申请再复制的实现中，自我赋值检查主要还可以避免无意义的内存分配与复制。

## **综合实践：实现安全的 ImageBuffer 类**

现在将前面的代码逐步组合起来。

这个程序是模拟图像缓冲区的教学示例，不是实际项目中的 OpenCV 源码。

## **完整代码**

创建 `day07_image_buffer.cpp`：

```
#include <iostream>
#include <cstddef>
#include <cassert>

class ImageBuffer
{
private:
    std::size_t size_;
    unsigned char* data_;

public:
    // 普通构造函数
    ImageBuffer(std::size_t size)
        : size_(size),
          data_(new unsigned char[size]{})
    {
        std::cout << "Constructor\n";
    }

    // 拷贝构造函数
    ImageBuffer(const ImageBuffer& other)
        : size_(other.size_),
          data_(new unsigned char[other.size_])
    {
        for (std::size_t i = 0; i < size_; ++i)
        {
            data_[i] = other.data_[i];
        }

        std::cout << "Copy constructor\n";
    }

    // 拷贝赋值运算符
    ImageBuffer& operator=(const ImageBuffer& other)
    {
        if (this == &other)
        {
            return *this;
        }

        auto newData = new unsigned char[other.size_];

        for (std::size_t i = 0; i < other.size_; ++i)
        {
            newData[i] = other.data_[i];
        }

        delete[] data_;

        data_ = newData;
        size_ = other.size_;

        std::cout << "Copy assignment\n";

        return *this;
    }

    // 修改某个像素
    void setPixel(std::size_t index, unsigned char value)
    {
        assert(index < size_);

        data_[index] = value;
    }

    // 获取图像大小
    std::size_t getSize() const
    {
        return size_;
    }

    // 输出缓冲区内容
    void print() const
    {
        for (std::size_t i = 0; i < size_; ++i)
        {
            std::cout << static_cast<int>(data_[i])
                      << ' ';
        }

        std::cout << '\n';
    }

    // 析构函数
    ~ImageBuffer()
    {
        delete[] data_;

        std::cout << "Destructor\n";
    }
};

int main()
{
    // 1. 创建原始图像
    ImageBuffer a(4);

    a.setPixel(0, 10);
    a.setPixel(1, 20);
    a.setPixel(2, 30);
    a.setPixel(3, 40);

    // 2. 拷贝构造
    ImageBuffer b = a;

    // 3. 修改 b 的像素
    b.setPixel(0, 100);

    std::cout << "Image a: ";
    a.print();

    std::cout << "Image b: ";
    b.print();

    // 4. 创建已有对象
    ImageBuffer c(2);

    // 5. 拷贝赋值
    c = a;

    std::cout << "Image c: ";
    c.print();

    std::cout << "Size of c: "
              << c.getSize() << '\n';

    return 0;
}
```

编译运行：

```
g++ -std=c++17 -Wall -Wextra -g day07_image_buffer.cpp -o day07_image_buffer

./day07_image_buffer
```

预期输出：

```
Constructor
Copy constructor
Image a: 10 20 30 40
Image b: 100 20 30 40
Constructor
Copy assignment
Image c: 10 20 30 40
Size of c: 4
Destructor
Destructor
Destructor
```
![[Pasted image 20261222123252.png]]
```
static_cast<int>(data_[i])
```

将 `unsigned char` 转换成整数输出，避免 `std::cout` 将其当作字符显示。

```
assert(index < size_);
```

用于在启用断言的调试环境中检查访问下标是否合法，需要 `<cassert>` 头文件。不过关闭断言后它不会进行检查，正式工程仍需根据业务要求处理越界问题。

可能会产生一个疑问：

前面已经学习了智能指针和 RAII，为什么这里又开始使用 `new` 和 `delete`？

因为手动实现一次资源管理类，可以帮助你真正理解编译器默认拷贝的局限、深浅拷贝以及移动语义。

**这是学习原理，不是推荐在实际项目中大量手动管理内存。**

实际上，使用 `std::vector` 可以大幅简化刚才的类。

```
class ImageBuffer
{
private:
    std::vector<unsigned char> data_;

public:
    ImageBuffer(std::size_t size)
        : data_(size)
    {
    }
};
```

对于这个类，我们不需要手动编写：

- 析构函数。
    
- 拷贝构造函数。
    
- 拷贝赋值运算符。

因为 `std::vector<unsigned char>` 已经实现了内存管理和元素拷贝。

这就是后面要学习的 Rule of Zero（零法则）的基本思想。

另外，并非所有浅拷贝都是错误的。后续学习 OpenCV 的 `cv::Mat` 时，你会接触到通过引用计数共享图像数据的机制，以及通过 `clone()` 获得独立图像数据的方式。

现在不需要提前学习 OpenCV 的接口，只需要理解不同拷贝方式对应的所有权关系。

- **思考（个人疑问）**

**普通指针管理动态内存** 和vector都需要手动编写深拷贝 浅拷贝都支持 那他们有什么区别？

**普通指针管理动态内存时，深拷贝需要手动实现；而** `vector` **默认就支持元素的拷贝，不需要再手动编写深拷贝。**

不过，`vector` 能否复制元素指向的资源，取决于元素的类型。
## **1. 普通指针：默认浅拷贝**

```
int* a = new int[3]{10, 20, 30};
int* b = a;
```
![[Pasted image 20261222123914.png]]
如果执行：

```
b[0] = 100;
cout << a[0]; // 100
```

如果想实现深拷贝，就需要手动申请新内存，再复制数据：

```
int* b = new int[3];

for (int i = 0; i < 3; i++) {
    b[i] = a[i];
}
```

还需要负责释放内存。

## **2. vector 存储普通数据：自动复制数据**

```
vector<int> a = {10, 20, 30};
vector<int> b = a;
```
![[Pasted image 20261222124126.png]]
如果执行：

```
b[0] = 100;
cout << a[0]; // 10
```

这里根本不需要自己申请内存或者编写拷贝构造函数，因为 `vector` 内部已经实现好了。

- 这和之前的知识点联系起来`vector`**存储独占智能指针**不能push_back，因为push_back是自动复制数据，而`unique_ptr` 禁用了拷贝构造函数，但支持移动构造函数。

```
vector<unique_ptr<int>> v; // 正确

auto p = make_unique<int>(10);

v.push_back(p);            // 错误：尝试拷贝
v.push_back(std::move(p)); // 正确：移动所有权
```
-  **如果拷贝整个 vector 呢？**

```
vector<unique_ptr<int>> v1;
v1.push_back(make_unique<int>(10));

vector<unique_ptr<int>> v2 = v1;            // 错误
vector<unique_ptr<int>> v3 = std::move(v1); // 正确
```

因为 `vector` 的拷贝构造函数需要拷贝内部元素，而 `unique_ptr` 不允许拷贝。
但是移动整个 `vector` 是可以的

-  **vector 扩容时怎么办？**

`vector` 扩容时，需要将原有元素转移到新的存储空间，但不一定要拷贝，也可以使用移动构造函数。因此，`unique_ptr` 不支持拷贝并不妨碍 `vector` 正常扩容。

| 操作             | `vector<int>` | `vector<unique_ptr<int>>` |
| -------------- | ------------- | ------------------------- |
| 创建容器           | ✅             | ✅                         |
| `push_back` 左值 | ✅             | ❌                         |
| `push_back` 右值 | ✅             | ✅                         |
| 拷贝整个容器         | ✅             | ❌                         |
| 移动整个容器         | ✅             | ✅                         |
| 容器扩容           | ✅             | ✅                         |

**核心理解：**`vector` **并不要求元素必须能够拷贝，而是你执行的具体操作决定了元素需要支持拷贝还是移动。**

## **3. vector 存储指针：情况就不同了**

```
vector<int*> a;
a.push_back(new int(10));

vector<int*> b = a;
```
![[Pasted image 20261222124955.png]]

此时：

```
*b[0] = 100;
cout << *a[0]; // 100
```

`vector` 确实复制了所有元素，但是因为元素是指针，所以复制的是地址。

如果想让指针指向的数据也被复制，就需要额外实现深拷贝逻辑。

 **浅拷贝和深拷贝的写法**

**浅拷贝：**

```
vector<int*> a;
a.push_back(new int(10));
a.push_back(new int(20));

vector<int*> b = a;
```

**深拷贝：**

```
vector<int*> b;

for (const auto* p : a) {
    b.push_back(new int(*p));
}
```
但是普通指针仍然需要手动释放：

```
for (auto p : a) {
    delete p;
}

for (auto p : b) {
    delete p;
}
```

如果使用**unique_ptr 实现深拷贝**

`unique_ptr` 虽然不允许拷贝自身，但允许我们复制它指向的数据，再创建一个新的智能指针。

```
vector<unique_ptr<int>> a;

a.push_back(make_unique<int>(10));
a.push_back(make_unique<int>(20));

vector<unique_ptr<int>> b;

for (const auto& p : a) {
    b.push_back(make_unique<int>(*p));
}
```

这里不需要手动 `delete`，而且异常发生时已创建的智能指针也能自动释放资源。

- 思考：vector已经封装好了自身的内存管理和逐元素拷贝逻辑，减少了我们需要手动管理资源的情况，但体现在哪？
[[vector，unique_ptr封装的意义]]

## **原理思考题（重点）**

假设我们需要处理一张 1920×1080 的灰度图像：

```
ImageBuffer a(1920 * 1080);

ImageBuffer b = a;
```

请回答：

1. 如果进行深拷贝，`b` 是否需要重新申请内存？                  
    
2. 需要复制多少字节的像素数据？
    
3. 如果 `a` 后续已经不需要使用了，这次数据复制是否有优化空间？
    
4. 如果直接将 `a.data_` 的地址交给 `b.data_`，为了避免重复释放，又应该如何处理 `a.data_`？

1.需要                        2.1920×1080字节
3.有。可以使用**移动构造函数**，直接转移内存的所有权，而不需要复制像素数据。
```
ImageBuffer b = std::move(a);
```
前提是`ImageBuffer` 具有能够正确转移资源的移动构造函数。
```
// 移动构造函数
    ImageBuffer(ImageBuffer&& other) noexcept
        : data_(other.data_), size_(other.size_)
    {
        other.data_ = nullptr;
        other.size_ = 0;
    }
```
4.将 `a.data_` 设置为 `nullptr`，同时将 `a.size_` 设置为 0，使 `a` 不再拥有原来的内存。

# **第四阶段：移动构造、移动赋值与 std::move**
## **为什么需要移动构造函数？**

上一阶段，我们已经实现了深拷贝：

```
ImageBuffer(const ImageBuffer& other)
    : size_(other.size_),
      data_(new unsigned char[other.size_])
{
    for (std::size_t i = 0; i < size_; ++i)
    {
        data_[i] = other.data_[i];
    }
}
```

这个函数可以正确复制图像数据，但需要重新申请内存并逐个复制像素。

假设现在有这样一个业务场景：

```
ImageBuffer a(1920 * 1080);
```

相机已经采集完成，并且我们需要将图像交给检测模块继续处理。

原来的对象 `a` 已经不再需要保留这份图像数据。

此时再进行深拷贝就可能产生不必要的开销。

如果能够直接转移这块内存的所有权，就不需要复制两百多万个像素。
![[Pasted image 20261222202115.png]]
对于我们这个 `ImageBuffer` 类：

|操作|深拷贝|移动构造|
|---|---|---|
|申请新的图像内存|需要|不需要|
|复制所有像素|需要|不需要|
|原对象保留图像|是|否|
|时间复杂度|O(n)|O(1)|

移动构造并不是将像素数据从一块内存搬运到另一块内存，而是改变哪一个对象拥有这块内存。
## **移动构造函数的基本语法**

先对比拷贝构造函数：

```
ImageBuffer(const ImageBuffer& other);
```

移动构造函数：

```
ImageBuffer(ImageBuffer&& other);
```

两者的主要区别就在参数上。

|参数类型|含义|
|---|---|
|`const ImageBuffer&`|通过常量引用访问原对象，进行拷贝|
|`ImageBuffer&&`|绑定右值，允许转移原对象的资源|

移动构造函数通常不使用 `const`，因为转移资源之后，需要修改原对象的指针和大小。

现在我们在 `ImageBuffer` 类中加入：

```
ImageBuffer(ImageBuffer&& other) noexcept
    : size_(other.size_),
      data_(other.data_)
{
    other.size_ = 0;

    other.data_ = nullptr;
}
```

这就是一个完整的移动构造函数。

相比之前的深拷贝构造，它反而更加简单。
## **移动构造函数逐行分析**

假设执行：

```
ImageBuffer a(4);

ImageBuffer b = std::move(a);
```

第一步：

```
size_(other.size_)
```

取得原对象中记录的缓冲区大小。

第二步：

```
data_(other.data_)
```

复制原对象的指针地址。

第三步：

```
other.size_ = 0;
other.data_ = nullptr;
```

将原对象恢复为空缓冲区状态。

这里的 `other` 引用的是 `a` 本身，并不是 `a` 的副本，所以修改 `other` 的成员就会改变 `a` 的成员。

浅拷贝：

```
data_ = other.data_;
```

移动：

```
data_ = other.data_;

other.data_ = nullptr;
other.size_ = 0;
```

浅拷贝之后，两个对象都可能尝试释放同一块内存。

而移动之后，只有目标对象负责释放这块内存。
## **移动赋值运算符**

移动构造是创建新对象：

```
ImageBuffer b = std::move(a);
```

移动赋值是将资源转移给已经存在的对象：

```
ImageBuffer a(4);
ImageBuffer b(8);

b = std::move(a);
```

此时 `b` 原本就拥有一块内存，因此移动赋值之前，需要先释放它原来的资源。

在类中添加：

```
ImageBuffer& operator=(ImageBuffer&& other) noexcept
{
    // 检查自我移动赋值
    if (this == &other)
    {
        return *this;
    }

    // 释放当前对象原来的内存
    delete[] data_;

    // 接管原对象的资源
    size_ = other.size_;
    data_ = other.data_;

    // 清空原对象
    other.size_ = 0;
    other.data_ = nullptr;

    return *this;
}
```
![[Pasted image 20261222202310.png]]
### **移动构造与移动赋值的区别**

|对比项|移动构造|移动赋值|
|---|---|---|
|目标对象|正在初始化|已经存在|
|是否需要释放目标对象原来的资源|不需要|需要妥善处理|
|是否需要考虑自我移动|通常不需要|需要|
|是否转移资源|是|是|
## **noexcept 是什么意思？**

我们在移动构造和移动赋值函数后面添加了一个新的关键字：

```
noexcept
```

它表示该函数承诺不会让异常逃出函数。

例如：

```
ImageBuffer(ImageBuffer&& other) noexcept;
```

在我们的移动构造函数中，只进行了整数赋值、指针赋值，没有动态分配内存，因此可以合理地使用 `noexcept`。

为什么工程中经常给移动构造函数添加 `noexcept`？

回顾之前学习的 `std::vector`。

当容器容量不足时，可能需要重新申请更大的内存，将原来的元素迁移过去。

如果元素支持不抛异常的移动构造，`vector` 就可以利用移动操作迁移元素。如果移动可能抛出异常而拷贝又可用，`vector` 在扩容时通常会优先选择拷贝，以便提供相应的异常安全保证。

因此，合理使用 `noexcept` 有助于标准库选择高效的移动操作。

异常的详细原理留到第六阶段学习。
## **综合实践：完善 ImageBuffer 类**

继续使用上一阶段的程序。

本次只新增三个成员函数：

```
// 移动构造
ImageBuffer(ImageBuffer&& other) noexcept;

// 移动赋值
ImageBuffer& operator=(ImageBuffer&& other) noexcept;

// 获取缓冲区地址，方便观察资源是否发生转移
const unsigned char* getData() const;
```
完整代码：
```
#include <iostream>
#include <cstddef>
#include <cassert>
#include <utility>

class ImageBuffer
{
private:
    std::size_t size_;
    unsigned char* data_;

public:
    // 普通构造函数
    ImageBuffer(std::size_t size)
        : size_(size),
          data_(new unsigned char[size]{})
    {
    }

    // 拷贝构造函数
    ImageBuffer(const ImageBuffer& other)
        : size_(other.size_),
          data_(new unsigned char[other.size_])
    {
        for (std::size_t i = 0; i < size_; ++i)
        {
            data_[i] = other.data_[i];
        }
    }

    // 拷贝赋值运算符
    ImageBuffer& operator=(const ImageBuffer& other)
    {
        if (this == &other)
        {
            return *this;
        }

        auto newData = new unsigned char[other.size_];

        for (std::size_t i = 0; i < other.size_; ++i)
        {
            newData[i] = other.data_[i];
        }

        delete[] data_;

        data_ = newData;
        size_ = other.size_;

        return *this;
    }

    // 新增：移动构造函数
    ImageBuffer(ImageBuffer&& other) noexcept
        : size_(other.size_),
          data_(other.data_)
    {
        other.size_ = 0;
        other.data_ = nullptr;
    }

    // 新增：移动赋值运算符
    ImageBuffer& operator=(ImageBuffer&& other) noexcept
    {
        if (this == &other)
        {
            return *this;
        }

        delete[] data_;

        size_ = other.size_;
        data_ = other.data_;

        other.size_ = 0;
        other.data_ = nullptr;

        return *this;
    }

    // 修改像素
    void setPixel(std::size_t index, unsigned char value)
    {
        assert(index < size_);

        data_[index] = value;
    }

    // 获取缓冲区大小
    std::size_t getSize() const
    {
        return size_;
    }

    // 新增：获取缓冲区地址
    const unsigned char* getData() const
    {
        return data_;
    }

    // 输出像素数据
    void print() const
    {
        for (std::size_t i = 0; i < size_; ++i)
        {
            std::cout << static_cast<int>(data_[i])
                      << ' ';
        }

        std::cout << '\n';
    }

    // 析构函数
    ~ImageBuffer()
    {
        delete[] data_;
    }
};

int main()
{
    ImageBuffer a(4);

    a.setPixel(0, 10);
    a.setPixel(1, 20);
    a.setPixel(2, 30);
    a.setPixel(3, 40);

    // 保存原始缓冲区的地址，用于验证
    const auto* oldData = a.getData();

    // 1. 移动构造
    ImageBuffer b = std::move(a);

    std::cout << std::boolalpha;

    std::cout << "a size: "
              << a.getSize() << '\n';

    std::cout << "b size: "
              << b.getSize() << '\n';

    std::cout << "a is null: "
              << (a.getData() == nullptr) << '\n';

    std::cout << "Same buffer: "
              << (b.getData() == oldData) << '\n';

    std::cout << "b: ";
    b.print();

    // 2. 移动赋值
    ImageBuffer c(2);

    c = std::move(b);

    std::cout << "b size: "
              << b.getSize() << '\n';

    std::cout << "c size: "
              << c.getSize() << '\n';

    std::cout << "Same buffer: "
              << (c.getData() == oldData) << '\n';

    std::cout << "c: ";
    c.print();

    return 0;
}
```
## **编译运行**

```
g++ -std=c++17 -Wall -Wextra -g day07_move.cpp -o day07_move

./day07_move
```

本例已使用 G++、C++17 进行实际编译和运行验证。

输出：

```
a size: 0
b size: 4
a is null: true
Same buffer: true
b: 10 20 30 40
b size: 0
c size: 4
Same buffer: true
c: 10 20 30 40
```
**分析整个程序的内存变化**
![[Pasted image 20261222214105.png]]
![[Pasted image 20261222214114.png]]
![[Pasted image 20261222214125.png]]
通过两次移动操作，图像缓冲区的所有权从 `a` 转移到 `b`，再转移到 `c`。

而图像数据的实际内存地址始终没有改变。

### **为什么 a 和 b 析构时不会重复释放内存？**

因为它们的指针已经被置为 `nullptr`。

C++ 允许：

```
delete[] nullptr;
```

这个操作不会释放任何实际资源，是安全的。

最终只有 `c` 的析构函数会释放最初的图像缓冲区。

**深入理解 std::move 的常见误区**
## **std::move 不代表一定发生移动**

```
ImageBuffer a(4);

std::move(a);
```

单独执行 `std::move(a)` 并不会改变 `a`。

只有后面发生相应的移动操作时，才可能转移资源。

例如：

```
ImageBuffer b = std::move(a);
```

这里执行了两个过程：

1. `std::move(a)` 将表达式转换为将亡值。
    
2. 编译器选择移动构造函数，真正完成资源转移。
## **对 const 对象使用 std::move**

```
const ImageBuffer a(4);

ImageBuffer b = std::move(a);
```

请思考，这里会调用拷贝构造还是移动构造？

答案是：在我们当前的类中，调用拷贝构造函数。

原因是：

```
std::move(a)
```

会保留 `const` 属性，得到可以绑定到 `const ImageBuffer&&` 的右值。

而我们的移动构造函数需要：

```
ImageBuffer(ImageBuffer&& other);
```

它无法接受这个 const 对象，因为移动操作需要修改原对象。

此时拷贝构造函数仍然可以接受它：

```
ImageBuffer(const ImageBuffer& other);
```
## **移动后的对象还能使用吗？**

可以，但需要根据类型规定的状态和操作要求来使用。

对于我们自己编写的 `ImageBuffer`，移动后明确规定：

```
size_ = 0;
data_ = nullptr;
```

因此可以调用：

```
a.getSize();
a.print();
```

也可以给它重新赋值：

```
a = ImageBuffer(8);
```

但是不能直接执行：

```
a.setPixel(0, 100);
```

因为此时缓冲区可能为空，并不存在第一个像素。

对于标准库中的许多类型，例如 `std::string`，移动后的对象通常处于**有效但具体值未指定的状态**，不能一律假定它们都是空的。
## **原理思考题（重点）**

假设使用我们今天编写的完整 `ImageBuffer` 类：

```
ImageBuffer a(4);

ImageBuffer b = a;

ImageBuffer c = std::move(a);

ImageBuffer d(8);

d = std::move(c);
```

请回答：

1. `b` 的创建调用了什么函数？          
    
2. `c` 的创建调用了什么函数？
    
3. `d = std::move(c)` 调用了什么函数？
    
4. 所有操作完成后，`a`、`b`、`c`、`d` 的 `size_` 分别是多少？
    
5. 这四个对象此时一共拥有几块有效的图像缓冲区？

1.拷贝构造   2.拷贝移动    3.移动赋值   4.a.size=0 b.size=4   5.2

```
enum InspectionStatus
{
    OK,
    NG,
    ERROR,
    TIMEOUT
};
```

使用方式：

```
InspectionStatus status = OK;
```

默认情况下，各枚举项的值依次为：

```
OK      = 0
NG      = 1
ERROR   = 2
TIMEOUT = 3
```

也可以手动指定：

```
enum InspectionStatus
{
    OK = 0,
    NG = 1,
    ERROR = 10,
    TIMEOUT = 20
};
```
# **第五阶段：enum class 类型安全枚举**

**回顾 C 语言中的 [[enum]]**
普通枚举虽然比直接使用整数更清晰，但在 C++ 中仍然存在一些不足。
### **问题一：枚举名称容易冲突**

假设质检系统中还存在一个相机状态枚举：

```
enum InspectionStatus
{
    OK,
    NG,
    ERROR
};

enum CameraStatus
{
    OK,
    DISCONNECTED,
    ERROR
};
```

如果在同一个作用域中定义它们，就会因为 `OK` 和 `ERROR` 重名而产生编译错误。

### **问题二：可以隐式转换为整数**

```
InspectionStatus status = NG;

int value = status;
```

这段代码可以编译。

但在复杂工程中，枚举状态与普通整数随意混用，容易导致错误。
## **C++11 的 enum class**

为了解决上述问题，C++11 引入了作用域枚举，也就是我们常说的强类型枚举。

```
enum class InspectionStatus
{
    OK,
    NG,
    ERROR,
    TIMEOUT
};
```

使用时需要指定枚举类型：

```
InspectionStatus status = InspectionStatus::OK;
```

判断状态：

```
if (status == InspectionStatus::OK)
{
    std::cout << "Inspection passed\n";
}
```

这里的 `::` 是作用域解析运算符。

你可以理解为：使用属于 `InspectionStatus` 枚举类型的 `OK`。

### **解决名称冲突**

现在可以同时定义：

```
enum class InspectionStatus
{
    OK,
    NG,
    ERROR
};

enum class CameraStatus
{
    OK,
    DISCONNECTED,
    ERROR
};
```

使用：

```
InspectionStatus result = InspectionStatus::OK;

CameraStatus camera = CameraStatus::OK;
```

虽然两个枚举中都存在 `OK`，但是它们分别属于不同的作用域，不会发生冲突。

两个枚举拥有各自独立的作用域。

## **enum class 的类型安全**

观察下面的代码：

```
enum class InspectionStatus
{
    OK,
    NG,
    ERROR,
    TIMEOUT
};

InspectionStatus status = InspectionStatus::NG;
```

如果写成：

```
int value = status;
```

会产生编译错误。

同样，下面的比较也无法通过编译：

```
if (status == 1)
{
}
```

正确写法：

```
if (status == InspectionStatus::NG)
{
}
```

如果确实需要将枚举转换为整数，可以显式转换：

```
int value = static_cast<int>(status);

std::cout << value << '\n';
```

输出：

```
1
```

在这里，`static_cast` 是 C++ 的显式类型转换方式。

### **enum 与 enum class 对比**

| 特性           | 普通 enum   | enum class |
| ------------ | --------- | ---------- |
| C 语言支持       | 支持        | 不支持        |
| C++ 支持       | 支持        | C++11 起支持  |
| 枚举项作用域       | 可能污染外部作用域 | 独立作用域      |
| 隐式转换为整数      | 可以        | 不可以        |
| 不同枚举类型直接比较   | 某些情况下可以   | 不可以        |
| 现代 C++ 工程中使用 | 兼容旧接口等场景  | 通常优先选择     |
## **enum class 与 switch 结合使用**

假设我们需要根据检测状态执行不同的操作。

最适合的是之前学过的 `switch` 语句。

创建 `day07_enum.cpp`：

```
#include <iostream>

enum class InspectionStatus
{
    OK,
    NG,
    ERROR,
    TIMEOUT
};

void handleResult(InspectionStatus status)
{
    switch (status)
    {
        case InspectionStatus::OK:
            std::cout << "Product passed\n";
            break;

        case InspectionStatus::NG:
            std::cout << "Product rejected\n";
            break;

        case InspectionStatus::ERROR:
            std::cout << "Inspection error\n";
            break;

        case InspectionStatus::TIMEOUT:
            std::cout << "Inspection timeout\n";
            break;
    }
}

int main()
{
    handleResult(InspectionStatus::OK);

    handleResult(InspectionStatus::NG);

    handleResult(InspectionStatus::ERROR);

    handleResult(InspectionStatus::TIMEOUT);

    return 0;
}
```

编译运行：

```
g++ -std=c++17 -Wall -Wextra day07_enum.cpp -o day07_enum

./day07_enum
```

预期输出：

```
Product passed
Product rejected
Inspection error
Inspection timeout
```
这种枚举加 `switch` 的写法，在嵌入式设备状态管理、通信协议处理、检测结果分发中会经常使用。

## **综合实践：升级上一节的检测记录**

这一次我们不引入完整的质检管理类，先修改数据结构和查询逻辑，确认理解后再整合。
### **第一步：修改结构体**

原来的写法：

```
struct InspectionRecord
{
    int id;
    std::string product;
    bool ok;
    int duration;
};
```

修改为：

```
struct InspectionRecord
{
    int id;
    std::string product;
    InspectionStatus status;
    int duration;
};
```

创建对象的方式也随之改变。

原来：

```
InspectionRecord r = {1, "A", true, 120};
```

现在：

```
InspectionRecord r =
{
    1,
    "A",
    InspectionStatus::OK,
    120
};
```

虽然代码变长了一些，但业务含义更加清晰。
### **第二步：封装枚举转字符串函数**

如果直接使用 `std::cout` 输出 `InspectionStatus`，默认情况下会编译失败。

因此我们编写一个转换函数：

```
const char* statusToString(InspectionStatus status)
{
    switch (status)
    {
        case InspectionStatus::OK:
            return "OK";

        case InspectionStatus::NG:
            return "NG";

        case InspectionStatus::ERROR:
            return "ERROR";

        case InspectionStatus::TIMEOUT:
            return "TIMEOUT";
    }

    return "UNKNOWN";
}
```

这里使用 `const char*` 返回字符串字面量。

由于每个 `case` 中都执行了 `return`，所以不需要再编写 `break`。

有了这个函数之后，输出检测记录就很简单了。

```
void printRecord(const InspectionRecord& r)
{
    std::cout << r.id << ' '
              << r.product << ' '
              << statusToString(r.status) << ' '
              << r.duration << "ms\n";
}
```
### **第三步：修改 Lambda 查询条件**

回顾 Day 6 中统计 NG 数量的代码：

```
auto ngCount = std::count_if(
    records.begin(),
    records.end(),
    [](const InspectionRecord& r)
    {
        return !r.ok;
    }
);
```

现在不再使用 `bool ok`，只需要修改 Lambda 内部的判断条件：

```
auto ngCount = std::count_if(
    records.begin(),
    records.end(),
    [](const InspectionRecord& r)
    {
        return r.status == InspectionStatus::NG;
    }
);
```

STL 算法的使用方式完全没有发生变化。
### **第四步：进一步封装通用统计函数**

既然需要分别统计 OK、NG、ERROR 和 TIMEOUT 的数量，是否需要编写四个几乎完全相同的函数？

其实可以利用 Day 6 学习的 Lambda 捕获机制，编写一个通用函数。

```
std::size_t countByStatus(
    const std::vector<InspectionRecord>& records,
    InspectionStatus target)
{
    return std::count_if(
        records.begin(),
        records.end(),
        [target](const InspectionRecord& r)
        {
            return r.status == target;
        }
    );
}
```

调用时根据需要传入不同的枚举项：

```
countByStatus(records, InspectionStatus::OK);

countByStatus(records, InspectionStatus::NG);

countByStatus(records, InspectionStatus::ERROR);
```

这样就实现了代码复用。

## **完整教学示例**

创建 `day07_inspection_status.cpp`：

```
#include <iostream>
#include <string>
#include <vector>
#include <algorithm>
#include <cstddef>

// 检测状态
enum class InspectionStatus
{
    OK,
    NG,
    ERROR,
    TIMEOUT
};

// 检测记录
struct InspectionRecord
{
    int id;
    std::string product;
    InspectionStatus status;
    int duration;
};

// 枚举转换为字符串
const char* statusToString(InspectionStatus status)
{
    switch (status)
    {
        case InspectionStatus::OK:
            return "OK";

        case InspectionStatus::NG:
            return "NG";

        case InspectionStatus::ERROR:
            return "ERROR";

        case InspectionStatus::TIMEOUT:
            return "TIMEOUT";
    }

    return "UNKNOWN";
}

// 输出检测记录
void printRecord(const InspectionRecord& r)
{
    std::cout << r.id << ' '
              << r.product << ' '
              << statusToString(r.status) << ' '
              << r.duration << "ms\n";
}

// 根据检测状态统计数量
std::size_t countByStatus(
    const std::vector<InspectionRecord>& records,
    InspectionStatus target)
{
    return std::count_if(
        records.begin(),
        records.end(),
        [target](const InspectionRecord& r)
        {
            return r.status == target;
        }
    );
}

int main()
{
    std::vector<InspectionRecord> records =
    {
        {1, "A", InspectionStatus::OK, 120},
        {2, "B", InspectionStatus::NG, 180},
        {3, "C", InspectionStatus::ERROR, 50},
        {4, "A", InspectionStatus::TIMEOUT, 500},
        {5, "B", InspectionStatus::OK, 150},
        {6, "C", InspectionStatus::NG, 200}
    };

    // 输出全部记录
    for (const auto& r : records)
    {
        printRecord(r);
    }

    std::cout << "Total: "
              << records.size() << '\n';

    std::cout << "OK count: "
              << countByStatus(records, InspectionStatus::OK)
              << '\n';

    std::cout << "NG count: "
              << countByStatus(records, InspectionStatus::NG)
              << '\n';

    std::cout << "Error count: "
              << countByStatus(records, InspectionStatus::ERROR)
              << '\n';

    std::cout << "Timeout count: "
              << countByStatus(records, InspectionStatus::TIMEOUT)
              << '\n';

    return 0;
}
```

编译运行：

```
g++ -std=c++17 -Wall -Wextra day07_inspection_status.cpp -o day07_status

./day07_status
```

预期输出：

```
1 A OK 120ms
2 B NG 180ms
3 C ERROR 50ms
4 A TIMEOUT 500ms
5 B OK 150ms
6 C NG 200ms
Total: 6
OK count: 2
NG count: 2
Error count: 1
Timeout count: 1
```
## **思考题**

观察以下代码：

```
enum class InspectionStatus
{
    OK = 0,
    NG = 1,
    ERROR = 5,
    TIMEOUT
};

InspectionStatus status = InspectionStatus::TIMEOUT;

std::cout << static_cast<int>(status) << '\n';
```

请回答：

1. 最终输出的整数是多少？
    
2. 为什么不直接使用 `int` 保存检测状态？
    
3. 为什么 `status == 1` 无法编译？
    
4. 相比使用 `bool ok`，采用 `enum class` 对质检系统有什么好处？

1.6  未显式赋值的枚举项，在前一个枚举项的值上加 1。
2.整数含义不明确，使用枚举还能够增强类型安全性。
3.`enum class` 不允许隐式转换为整数，因此不能直接与整数比较。
4.防止名称冲突和隐式转换，从业务角度看，还可以区分 OK、NG、ERROR、TIMEOUT，而不局限于两种结果。

# **第六阶段：C++ 异常处理**

## **为什么需要异常处理？**

假设我们在编写一个图像检测函数。

当检测失败时，程序需要通知调用者。

你以前使用 C 语言时，可能会通过返回值表示错误：

```
int init_camera(int device_id)
{
    if (device_id < 0)
    {
        return -1;
    }

    return 0;
}
```

调用时：

```
int ret = init_camera(-1);

if (ret != 0)
{
    printf("Camera init failed\n");
}
```

这种方式完全正确，而且在 Linux 系统编程中非常常见。

例如：

- `open()` 打开文件失败时返回 `-1`。
    
- `read()` 读取失败时返回 `-1`。
    
- `pthread_create()` 创建线程失败时返回相应的非零错误码。
    

但当函数调用层次越来越多时，每一层可能都需要检查并传递错误。

```
int captureImage()
{
    // 模拟图像采集失败
    return -1;
}

int inspectProduct()
{
    if (captureImage() != 0)
    {
        return -1;
    }

    return 0;
}

int main()
{
    if (inspectProduct() != 0)
    {
        std::cout << "Inspection failed\n";
    }
}
```

C++ 除了支持这种错误返回方式之外，还提供了异常处理机制。
## **try、throw、catch 基本语法**

C++ 异常处理主要涉及三个关键字。

|关键字|作用|
|---|---|
|`try`|包含可能抛出异常的代码|
|`throw`|抛出异常|
|`catch`|捕获并处理匹配的异常|

先看一个最简单的完整示例：

```
#include <iostream>

int main()
{
    try
    {
        std::cout << "Start inspection\n";

        throw 100;

        std::cout << "Inspection finished\n";
    }
    catch (int error)
    {
        std::cout << "Error code: "
                  << error << '\n';
    }

    std::cout << "Program continues\n";

    return 0;
}
```

预期输出：

```
Start inspection
Error code: 100
Program continues
```

注意：

```
std::cout << "Inspection finished\n";
```

并没有执行。

因为程序执行到：

```
throw 100;
```

时，会转入异常处理流程，找到能够处理这个异常的 `catch`。
![[Pasted image 20261223171517.png]]
C++ 支持抛出整数等类型，但实际开发通常使用标准异常类，以便携带更明确的错误信息。
## **C++ 标准异常类**

例如：

```
#include <stdexcept>
```

其中提供了多种常用异常类型。

|异常类型|常见用途|
|---|---|
|`std::invalid_argument`|参数不合法|
|`std::out_of_range`|访问范围越界|
|`std::runtime_error`|程序运行过程中发生错误|
|`std::logic_error`|程序逻辑或使用方式存在问题|
|`std::bad_alloc`|动态内存分配失败，定义在 `<new>` 中|

它们都直接或间接继承自 `std::exception`。
![[Pasted image 20261223171558.png]]
现在我们使用标准异常类改进前面的相机初始化示例。

```
#include <iostream>
#include <stdexcept>

void initCamera(int deviceId)
{
    if (deviceId < 0)
    {
        throw std::invalid_argument(
            "Invalid camera device ID"
        );
    }

    std::cout << "Camera initialized\n";
}

int main()
{
    try
    {
        initCamera(-1);
    }
    catch (const std::invalid_argument& e)
    {
        std::cout << e.what() << '\n';
    }

    return 0;
}
```

预期输出：

```
Invalid camera device ID
```

### **重点理解 e.what()**

```
throw std::invalid_argument(
    "Invalid camera device ID"
);
```

创建并抛出一个异常对象，其中包含错误信息。

而：

```
catch (const std::invalid_argument& e)
```

捕获该异常对象。

通过：

```
e.what()
```

可以获取它携带的错误信息。

### **为什么使用 const 引用捕获异常？**

```
catch (const std::exception& e)
```

这里与之前学习的常量引用和继承知识有关。

- 避免额外复制异常对象。
    
- 不通过引用修改异常对象。
    
- 捕获基类引用时，可以保留派生类异常对象的多态行为，避免对象切片。[[对象切片和多态]]

这是工程中非常常见的写法。
## **捕获多种异常**

一个 `try` 块可以对应多个 `catch`。

```
try
{
    initCamera(-1);
}
catch (const std::invalid_argument& e)
{
    std::cout << "Parameter error: "
              << e.what() << '\n';
}
catch (const std::runtime_error& e)
{
    std::cout << "Runtime error: "
              << e.what() << '\n';
}
catch (const std::exception& e)
{
    std::cout << "Other error: "
              << e.what() << '\n';
}
```

当异常被抛出之后，系统按照 `catch` 的排列顺序寻找匹配的处理程序。

**派生类异常应该放在基类异常之前。**

例如，不应该将：

```
catch (const std::exception& e)
```

放在：

```
catch (const std::invalid_argument& e)
```

之前。

因为 `std::exception` 已经能够捕获 `std::invalid_argument`，后面更具体的处理就没有机会执行。

还可以使用：

```
catch (...)
{
    std::cout << "Unknown exception\n";
}
```

捕获之前没有匹配到的其他 C++ 异常。这种通用处理通常放在最后。

注意，`catch (...)` 并不能保证捕获诸如非法内存访问、段错误等所有程序故障。
## **异常传播（重点）**

异常处理的一个重要特点是：异常可以沿函数调用关系向上传播。

例如：

```
#include <iostream>
#include <stdexcept>

void captureImage()
{
    std::cout << "Capture image\n";

    throw std::runtime_error("Camera disconnected");
}

void inspectProduct()
{
    std::cout << "Start inspection\n";

    captureImage();

    std::cout << "Inspection finished\n";
}

int main()
{
    try
    {
        inspectProduct();
    }
    catch (const std::exception& e)
    {
        std::cout << e.what() << '\n';
    }

    std::cout << "Main continues\n";

    return 0;
}
```

预期输出：

```
Start inspection
Capture image
Camera disconnected
Main continues
```

这里 `captureImage()` 和 `inspectProduct()` 内部都没有编写 `try-catch`。

但是异常最终被 `main()` 中的 `catch` 捕获。
![[Pasted image 20261223171643.png]]
这与 C 语言中逐层返回错误码的方式有所不同。

异常也不能无限制地传播。如果最终没有找到匹配的异常处理程序，程序将调用 `std::terminate()`，通常会终止运行。
## **栈展开与 RAII（核心知识）**

还记得 Day 5 学习的 RAII 吗？

当对象生命周期结束时，析构函数负责释放对象管理的资源。

当异常在函数调用关系中传播，并退出相应的作用域时，已经完成构造的局部对象会按相应顺序析构。

这个过程称为**栈展开（Stack Unwinding）**。

通过一个实验理解：

```
#include <iostream>
#include <stdexcept>

class CameraSession
{
public:
    CameraSession()
    {
        std::cout << "Camera opened\n";
    }

    ~CameraSession()
    {
        std::cout << "Camera closed\n";
    }
};

void captureImage()
{
    CameraSession camera;

    std::cout << "Capturing image\n";

    throw std::runtime_error("Capture failed");
}

int main()
{
    try
    {
        captureImage();
    }
    catch (const std::exception& e)
    {
        std::cout << e.what() << '\n';
    }

    return 0;
}
```

预期输出：

```
Camera opened
Capturing image
Camera closed
Capture failed
```

请特别注意第三行：

```
Camera closed
```

虽然 `captureImage()` 因异常提前退出，但 `camera` 对象的析构函数仍然被执行。
## **为什么裸指针容易在异常场景下发生内存泄漏？**

观察下面的代码：

```
void processImage()
{
    int* data = new int[100];

    throw std::runtime_error("Process failed");

    delete[] data;
}
```

当异常抛出后，后面的：

```
delete[] data;
```

不会执行。

因此，动态分配的内存发生泄漏。

如果使用 Day 5 学过的 `unique_ptr`：

```
#include <memory>
#include <stdexcept>

void processImage()
{
    auto data = std::make_unique<int[]>(100);

    throw std::runtime_error("Process failed");
}
```

当异常传播并退出 `processImage()` 的作用域时，`data` 的析构函数会执行，自动释放管理的内存。

|资源管理方式|异常发生后|
|---|---|
|裸指针配合手动 delete|可能跳过释放操作|
|`std::unique_ptr`|通过析构函数自动释放|
|`std::vector`|通过析构函数自动释放|
|正确设计的 RAII 类|通过析构函数自动释放|

**这就是为什么现代 C++ 强调使用 RAII 管理资源，而不是在函数结尾单纯依靠手动释放。**
## **重新理解 noexcept**

上一阶段的移动构造函数中使用了：

```
ImageBuffer(ImageBuffer&& other) noexcept
```

`noexcept` 表示该函数承诺不会让异常传播到函数外部。

例如：

```
int getValue() noexcept
{
    return 100;
}
```

但是，如果编写了这样的代码：

```
void test() noexcept
{
    throw std::runtime_error("Error");
}
```

当异常试图逃出这个函数时，程序将调用 `std::terminate()`。

因此：

- `noexcept` 并不会自动处理异常。
    
- `noexcept` 并不会阻止你编写 `throw`。
    
- 不能随意给可能向外抛出异常的函数添加 `noexcept`。
    

在之前的 `ImageBuffer` 移动构造函数中，由于只进行整数和指针操作，没有动态内存申请，所以可以合理地声明为 `noexcept`。
## **综合实践：处理质检异常**

现在回到上一阶段使用的质检状态枚举。

我们的需求是：

1. 检测分数在 0～100 之间。
    
2. 分数大于等于 80，产品合格。
    
3. 分数低于 80，产品不合格。
    
4. 输入分数非法时，抛出参数异常。
    
5. 相机未准备好时，抛出运行时异常。
    
6. 检测异常发生时，将本次检测记录为 ERROR，继续处理下一个产品。
    

## **首先区分 NG 和 ERROR**

这是实际开发中非常重要的业务概念。

- **NG**：算法正常执行，但产品不合格。
    
- **ERROR**：算法或设备执行异常，无法可靠判断产品是否合格。
    

因此，产品不合格本身并不需要抛出 C++ 异常。

## **编写检测函数**

```
InspectionStatus inspect(int score, bool cameraReady)
{
    if (score < 0 || score > 100)
    {
        throw std::invalid_argument(
            "Invalid inspection score"
        );
    }

    if (!cameraReady)
    {
        throw std::runtime_error(
            "Camera not ready"
        );
    }

    if (score >= 80)
    {
        return InspectionStatus::OK;
    }

    return InspectionStatus::NG;
}
```

可以看到，这个函数同时使用了两种处理方式：

- 使用 `return` 返回正常业务结果。
    
- 使用 `throw` 报告异常情况。
## **完整代码**
```
#include <iostream>
#include <stdexcept>

// 检测状态
enum class InspectionStatus
{
    OK,
    NG,
    ERROR,
    TIMEOUT
};

// 状态转换为字符串
const char* statusToString(InspectionStatus status)
{
    switch (status)
    {
        case InspectionStatus::OK:
            return "OK";

        case InspectionStatus::NG:
            return "NG";

        case InspectionStatus::ERROR:
            return "ERROR";

        case InspectionStatus::TIMEOUT:
            return "TIMEOUT";
    }

    return "UNKNOWN";
}

// 模拟产品检测
InspectionStatus inspect(int score, bool cameraReady)
{
    if (score < 0 || score > 100)
    {
        throw std::invalid_argument(
            "Invalid inspection score"
        );
    }

    if (!cameraReady)
    {
        throw std::runtime_error(
            "Camera not ready"
        );
    }

    return score >= 80
        ? InspectionStatus::OK
        : InspectionStatus::NG;
}

// 执行检测并处理异常
void runInspection(
    int id,
    int score,
    bool cameraReady)
{
    InspectionStatus status;

    try
    {
        status = inspect(score, cameraReady);
    }
    catch (const std::invalid_argument& e)
    {
        std::cout << "Parameter error: "
                  << e.what() << '\n';

        status = InspectionStatus::ERROR;
    }
    catch (const std::runtime_error& e)
    {
        std::cout << "Runtime error: "
                  << e.what() << '\n';

        status = InspectionStatus::ERROR;
    }

    std::cout << "Product #" << id
              << ": "
              << statusToString(status)
              << '\n';
}

int main()
{
    // 正常合格
    runInspection(1, 90, true);

    // 正常不合格
    runInspection(2, 60, true);

    // 参数非法
    runInspection(3, -10, true);

    // 相机异常
    runInspection(4, 85, false);

    // 继续正常检测
    runInspection(5, 95, true);

    return 0;
}
```

编译运行：

```
g++ -std=c++17 -Wall -Wextra day07_exception.cpp -o day07_exception

./day07_exception
```

预期输出：

```
Product #1: OK
Product #2: NG
Parameter error: Invalid inspection score
Product #3: ERROR
Runtime error: Camera not ready
Product #4: ERROR
Product #5: OK
```
举例:**验证标准容器异常**
```
std::vector<int> nums = {10, 20, 30};

try
{
    std::cout << nums.at(5) << '\n';
}
catch (const std::out_of_range& e)
{
    std::cout << e.what() << '\n';
}
```
这里不用自己写 `throw`，因为 `std::vector` **的** `at()` **成员函数内部已经实现了异常抛出机制**。
## `at()` **和** `[]` **的区别**

| 对比                | `nums.at(5)`           | `nums[5]` |
| ----------------- | ---------------------- | --------- |
| 是否检查下标            | 是                      | 通常不检查     |
| 越界行为              | 抛出 `std::out_of_range` | 未定义行为     |
| 能否通过上述 catch 捕获越界 | 能                      | 不能保证      |
## **什么时候需要自己写 throw？**

当你自己定义异常触发条件时：

```
try
{
    int age = -1;

    if (age < 0)
    {
        throw std::invalid_argument("年龄不能为负数");
    }
}
catch (const std::invalid_argument& e)
{
    std::cout << e.what() << '\n';
}
```

**记住：**`throw` **不一定要直接写在** `try` **代码块中，也可以发生在** `try` **所调用的函数内部。** 只要异常传播到匹配的 `catch`，就可以被捕获。
## **原理思考题**

观察下面这段代码：

```
void test()
{
    auto ptr = std::make_unique<int>(100);

    std::cout << "A\n";

    throw std::runtime_error("Error");

    std::cout << "B\n";
}

int main()
{
    try
    {
        test();

        std::cout << "C\n";
    }
    catch (const std::exception& e)
    {
        std::cout << "D\n";
    }

    std::cout << "E\n";

    return 0;
}
```

请回答：

1. 程序会按照什么顺序输出字母？
    
2. `ptr` 所管理的整数内存会发生泄漏吗？
    
3. 如果将 `unique_ptr` 改成裸指针，并且在 `throw` 后面才执行 `delete`，会发生什么？
    
4. 在质检项目中，正常检测出 NG，是否必须抛出 C++ 异常？

1.ADE 2.不会 3.会发生内存泄漏 4.否 因为这是正常的业务逻辑

# **第七阶段：函数模板与类模板**

模板是已经使用过很多次、但还没有系统学习的知识。

例如：

```
std::vector<int> nums;

std::vector<InspectionRecord> records;

std::unique_ptr<CameraDevice> camera;

std::function<void(int)> callback;
```

这些都是 C++ 模板的实际应用。

先学习如何编写简单模板，再使用模板改进质检记录管理程序。
## **为什么需要模板？**

假设现在需要实现一个函数，返回两个整数中较大的值。

```
int getMax(int a, int b)
{
    return a > b ? a : b;
}
```

使用：

```
std::cout << getMax(10, 20);
```

输出：

```
20
```

但如果还需要比较两个浮点数：

```
double getMax(double a, double b)
{
    return a > b ? a : b;
}
```

如果还需要比较 `float`、`long` 等类型，就可能继续编写多个重载函数。

仔细观察这些函数，它们的实现逻辑是完全相同的，唯一的区别就是数据类型。

那么有没有办法只写一份代码，让编译器根据具体的数据类型生成相应的函数？

这就是函数模板要解决的问题。
## **函数模板的基本语法**

```
template <typename T>

T getMax(T a, T b)
{
    return a > b ? a : b;
}
```

这段代码实际上可以分成两部分。

第一部分：

```
template <typename T>
```

声明这是一个模板，其中 `T` 是一个类型参数。

第二部分：

```
T getMax(T a, T b)
```

使用 `T` 作为函数参数和返回值的类型。

`T` 不是某种固定的数据类型，而是一个等待编译器根据使用情况确定的类型参数。
![[Pasted image 20261223184106.png]]
这里的 `typename` 也可以写成 `class`：

```
template <class T>
```

对于这里的类型模板参数，两种写法含义相同。

目前统一使用 `typename`，更容易理解它是在声明一个类型参数。
## **第一个完整函数模板程序**

创建 `day07_template.cpp`：

```
#include <iostream>
#include <string>

template <typename T>
T getMax(T a, T b)
{
    return a > b ? a : b;
}

int main()
{
    std::cout << getMax(10, 20) << '\n';

    std::cout << getMax(1.5, 2.5) << '\n';

    std::cout << getMax(
        std::string("Camera"),
        std::string("Vision")
    ) << '\n';

    return 0;
}
```

编译运行：

```
g++ -std=c++17 -Wall -Wextra day07_template.cpp -o day07_template

./day07_template
```

预期输出：

```
20
2.5
Vision
```

同一份模板分别支持了：

- `int`
    
- `double`
    
- `std::string`
    

需要注意，模板并不是能够处理任何类型。

这个函数使用了：

```
a > b
```

因此传入的数据类型必须支持相应的比较操作，否则实例化时就可能产生编译错误。
## **模板类型推导**

下面两种调用形式都可以使用。

### **自动类型推导**

```
getMax(10, 20);
```

编译器根据参数推导出：

```
T = int
```

### **显式指定模板参数**

```
getMax<int>(10, 20);
```

这里不需要编译器推导，由我们明确指定 `T` 为 `int`。

现在考虑一种特殊情况：

```
getMax(10, 2.5);
```

这段代码会编译失败。

因为：

- 第一个参数推导出的 `T` 是 `int`。
    
- 第二个参数推导出的 `T` 是 `double`。
    
- 但我们的模板只定义了一个 `T`。

解决办法之一是显式指定类型：

```
getMax<double>(10, 2.5);
```

这样两个参数都按照 `double` 类型接收。
## **多个模板参数**

如果我们本来就希望函数能够接收两种不同的数据类型，可以使用多个模板参数。

```
template <typename T1, typename T2>
auto add(T1 a, T2 b)
{
    return a + b;
}
```

调用：

```
auto result = add(10, 2.5);

std::cout << result << '\n';
```

此时：

```
T1 = int
T2 = double
```

根据通常的算术转换规则，计算结果是 `double` 类型的 `12.5`。

这里的 `auto` 返回类型由编译器根据 `return` 表达式推导，C++14 起支持这种写法。

回顾学习过的泛型 Lambda 

```
auto add = [](auto a, auto b)
{
    return a + b;
};
```

编译器会为这个 Lambda 提供模板化的调用运算符，因此它也能处理不同类型的调用。

这就是泛型 Lambda 与函数模板之间的联系。
## **类模板**

## **从普通类过渡到类模板**

回顾 Day 6 的质检管理类：

```
class InspectionSystem
{
private:
    std::vector<InspectionRecord> records_;

public:
    void addRecord(const InspectionRecord& record)
    {
        records_.push_back(record);
    }

    std::size_t getTotalCount() const
    {
        return records_.size();
    }
};
```

这个类只能管理 `InspectionRecord` 类型的数据。

假设项目中还需要管理相机配置、设备日志和检测分数，如果这些数据都需要添加、查询、统计等通用操作，能不能将通用的数据管理逻辑提取出来？

我们可以使用类模板。

```
template <typename T>
class DataStore
{
private:
    std::vector<T> data_;

public:
    void add(const T& value)
    {
        data_.push_back(value);
    }

    std::size_t size() const
    {
        return data_.size();
    }
};
```

观察它和之前的普通类有什么区别：

|普通类|类模板|
|---|---|
|`class InspectionSystem`|`template <typename T> class DataStore`|
|`std::vector<InspectionRecord>`|`std::vector<T>`|
|`const InspectionRecord&`|`const T&`|
|只能管理检测记录|可以针对不同类型实例化|

这里并没有引入新的数据管理逻辑，只是将固定的数据类型替换成了模板类型参数 `T`。

## **如何创建类模板对象？**

```
DataStore<int> intStore;

DataStore<double> doubleStore;

DataStore<InspectionRecord> recordStore;
```
![[Pasted image 20261223191113.png]]

调用成员函数时：
```
intStore.add(10);
intStore.add(20);

doubleStore.add(1.5);

recordStore.add(
    {1, "A", InspectionStatus::OK, 120}
);
```

可以将 `DataStore<int>` 理解成这样的具体类：
```
class IntDataStore
{
private:
    std::vector<int> data_;

public:
    void add(const int& value)
    {
        data_.push_back(value);
    }

    std::size_t size() const
    {
        return data_.size();
    }
};
```

这只是帮助理解模板实例化的等价模型。

同理，`DataStore<double>` 会使用 `double` 作为对应的类型。

需要特别注意，`DataStore<int>` 和 `DataStore<double>` 是两个不同的类型，并不是一个能够在运行时随意改变数据类型的类。
## **第一个完整类模板程序**
```
#include <iostream>
#include <vector>
#include <string>
#include <cstddef>

template <typename T>
class DataStore
{
private:
    std::vector<T> data_;

public:
    // 添加数据
    void add(const T& value)
    {
        data_.push_back(value);
    }

    // 获取数据数量
    std::size_t size() const
    {
        return data_.size();
    }

    // 根据下标获取数据副本
    T get(std::size_t index) const
    {
        return data_.at(index);
    }
};

int main()
{
    // 管理整数
    DataStore<int> intStore;

    intStore.add(10);
    intStore.add(20);
    intStore.add(30);

    std::cout << intStore.size() << '\n';

    std::cout << intStore.get(1) << '\n';

    // 管理字符串
    DataStore<std::string> stringStore;

    stringStore.add("Camera");
    stringStore.add("Inspection");

    std::cout << stringStore.size() << '\n';

    std::cout << stringStore.get(0) << '\n';

    return 0;
}
```

编译运行：

```
g++ -std=c++17 -Wall -Wextra day07_class_template.cpp -o day07_class_template

./day07_class_template
```

预期输出：

```
3
20
2
Camera
```

这里使用：

```
data_.at(index);
```

而不是：

```
data_[index];
```

就是为了结合上一阶段学习的异常处理。

当下标越界时，`at()` 会抛出 `std::out_of_range`。

另外，当前 `get()` 有意采用按值返回，方便调用者获得独立的数据副本。这可能产生复制成本。如果实际项目需要避免复制，可以进一步设计引用返回接口，同时考虑对象生命周期和容器迭代器失效问题。
## **类模板中，成员函数如何在类外定义？**

之前学习 C++ 多文件编程时，我们经常将声明和实现分开。

普通类的成员函数可以这样写：

```
void InspectionSystem::printAll() const
{
    // 函数实现
}
```

类模板稍微不同。

先在类内部声明：

```
template <typename T>
class DataStore
{
private:
    std::vector<T> data_;

public:
    void add(const T& value);
};
```

然后在类外部定义：

```
template <typename T>
void DataStore<T>::add(const T& value)
{
    data_.push_back(value);
}
```

注意这两个地方：

- 类外定义之前仍然需要 `template <typename T>`。
    
- 类名需要写成 `DataStore<T>`，而不是单独的 `DataStore`。
    

### **为什么模板的实现通常放在头文件中？**

因为编译器在进行模板实例化时，通常需要看到模板的定义。

因此在工程中，模板的声明和实现一般一起放在 `.h` 或 `.hpp` 文件中。

也存在显式实例化等能够分离实现的方案，不过现阶段不需要深入学习。
## **综合实践：模板、Lambda 和 STL 算法的结合**

这一部分是模板学习的重点。

假设我们的 `DataStore` 不仅要保存数据，还要统计满足指定条件的数据数量。
## **先回顾普通统计函数**

Day 6 中，我们使用过：

```
std::size_t countNG() const
{
    return std::count_if(
        records_.begin(),
        records_.end(),
        [](const InspectionRecord& r)
        {
            return !r.ok;
        }
    );
}
```

它只能统计 NG 记录。

但我们现在希望 `DataStore` 能够统计各种不同的数据：

- 整数容器中大于 20 的数据。
    
- 质检记录中所有 NG 记录。
    
- 检测耗时超过 200ms 的记录。

这些需求的遍历和计数逻辑都是相同的，区别仅仅是判断条件。

因此可以编写一个成员函数模板。
## **在类模板中定义成员函数模板**

给刚才的 `DataStore` 增加：

```
template <typename Predicate>
std::size_t countIf(Predicate pred) const
{
    return std::count_if(
        data_.begin(),
        data_.end(),
        pred
    );
}
```
这里出现了两个不同的模板参数。

|模板参数|决定什么|
|---|---|
|`T`|容器中存储的数据类型|
|`Predicate`|传入判断函数的类型|

例如：

```
DataStore<int> store;

store.add(10);
store.add(20);
store.add(30);
```

统计大于 15 的数据：

```
auto count = store.countIf([](int n)
{
    return n > 15;
});
```

编译器会根据传入的 Lambda 推导 `Predicate` 的实际类型。

这里的 `pred` 就是你调用 `countIf()` 时传入的 **Lambda 表达式**。

最终统计结果为 `2`。
## **完整项目示例**

现在把上一阶段的枚举、上一节的 STL 算法以及今天的模板组合起来。

创建 `day07_datastore.cpp`：

```
#include <iostream>
#include <vector>
#include <string>
#include <algorithm>
#include <cstddef>

// ==================== 检测状态 ====================

enum class InspectionStatus
{
    OK,
    NG,
    ERROR,
    TIMEOUT
};

// ==================== 检测记录 ====================

struct InspectionRecord
{
    int id;
    std::string product;
    InspectionStatus status;
    int duration;
};

// ==================== 通用数据管理类 ====================

template <typename T>
class DataStore
{
private:
    std::vector<T> data_;

public:
    // 添加数据
    void add(const T& value)
    {
        data_.push_back(value);
    }

    // 获取数据数量
    std::size_t size() const
    {
        return data_.size();
    }

    // 根据下标获取数据副本
    T get(std::size_t index) const
    {
        return data_.at(index);
    }

    // 通用条件统计
    template <typename Predicate>
    std::size_t countIf(Predicate pred) const
    {
        return std::count_if(
            data_.begin(),
            data_.end(),
            pred
        );
    }
};

// ==================== 主函数 ====================

int main()
{
    // 1. 使用模板类管理整数
    DataStore<int> nums;

    nums.add(10);
    nums.add(20);
    nums.add(30);

    auto numberCount = nums.countIf([](int n)
    {
        return n > 15;
    });

    std::cout << "Numbers > 15: "
              << numberCount << '\n';

    // 2. 使用同一个模板类管理检测记录
    DataStore<InspectionRecord> records;

    records.add({1, "A", InspectionStatus::OK, 120});
    records.add({2, "B", InspectionStatus::NG, 250});
    records.add({3, "A", InspectionStatus::ERROR, 50});
    records.add({4, "B", InspectionStatus::NG, 310});
    records.add({5, "C", InspectionStatus::OK, 150});

    // 3. 统计 NG 数量
    auto ngCount = records.countIf(
        [](const InspectionRecord& r)
        {
            return r.status == InspectionStatus::NG;
        }
    );

    // 4. 统计 OK 数量
    auto okCount = records.countIf(
        [](const InspectionRecord& r)
        {
            return r.status == InspectionStatus::OK;
        }
    );

    // 5. 通过值捕获统计慢检测记录
    int threshold = 200;

    auto slowCount = records.countIf(
        [threshold](const InspectionRecord& r)
        {
            return r.duration > threshold;
        }
    );

    std::cout << "Total: "
              << records.size() << '\n';

    std::cout << "NG count: "
              << ngCount << '\n';

    std::cout << "OK count: "
              << okCount << '\n';

    std::cout << "Slow count: "
              << slowCount << '\n';

    return 0;
}
```

编译运行：

```
g++ -std=c++17 -Wall -Wextra day07_datastore.cpp -o day07_datastore

./day07_datastore
```

预期输出：

```
Numbers > 15: 2
Total: 5
NG count: 2
OK count: 2
Slow count: 2
```
## **联系之前使用过的 STL**

现在可以进一步理解，为什么 C++ 标准库中的容器和算法具有如此好的通用性。

| 之前使用的代码                         | 背后的模板应用              |
| ------------------------------- | -------------------- |
| `std::vector<int>`              | 整数类型的容器类模板实例         |
| `std::vector<InspectionRecord>` | 质检记录类型的容器类模板实例       |
| `std::unique_ptr<CameraDevice>` | 管理相机对象的智能指针类模板实例     |
| `std::function<void(int)>`      | 使用指定调用签名的类模板实例       |
| `std::sort()`                   | 根据迭代器与比较函数类型实例化的函数模板 |
| `std::count_if()`               | 根据迭代器与谓词类型实例化的函数模板   |

模板的主要价值不是减少几个类型名称，而是**将通用逻辑与具体数据类型分离，实现代码复用，同时保留编译期类型检查。**

实际开发中，也没有必要将所有业务类都改为模板。例如 Day 6 的 `InspectionSystem` 包含质检告警、良品率统计等特定业务逻辑，保留为普通类通常更加合理。

我们这里的 `DataStore` 只是为了学习模板而抽取出的通用数据管理组件。

## **原理思考题（重点）**

观察下面的代码：

```
template <typename T>
class Box
{
private:
    T value_;

public:
    Box(T value)
        : value_(value)
    {
    }

    T getValue() const
    {
        return value_;
    }
};

int main()
{
    Box<int> a(100);

    Box<double> b(3.14);

    std::cout << a.getValue() << '\n';

    std::cout << b.getValue() << '\n';
}
```

请回答：

1. 创建 `a` 时，`T` 是什么类型？
    
2. 创建 `b` 时，`T` 是什么类型？
    
3. `a.getValue()` 和 `b.getValue()` 的返回值类型分别是什么？
    
4. 模板的实例化主要发生在编译期间，还是程序运行期间？
    
5. 使用模板相比为每种类型单独编写一个类，有什么好处？

1.int     2.double    3.int double    4.编译期间 
5.提高代码的复用率，将通用逻辑与具体数据类型分离，同时保留编译期类型检查。

# **第八阶段：Rule of Three、Five、Zero**
## **回顾 ImageBuffer 类**

在第三阶段和第四阶段，我们编写了一个手动管理图像内存的类。

它包含以下成员函数：

```
class ImageBuffer
{
private:
    std::size_t size_;
    unsigned char* data_;

public:
    // 普通构造函数
    ImageBuffer(std::size_t size);

    // 析构函数
    ~ImageBuffer();

    // 拷贝构造
    ImageBuffer(const ImageBuffer& other);

    // 拷贝赋值
    ImageBuffer& operator=(const ImageBuffer& other);

    // 移动构造
    ImageBuffer(ImageBuffer&& other) noexcept;

    // 移动赋值
    ImageBuffer& operator=(ImageBuffer&& other) noexcept;
};
```

我们为了安全地管理一块动态内存，编写了这么多特殊成员函数。

有没有更加简洁的实现方式？

在回答这个问题之前，先理解三个设计法则。

## **Rule of Three（三法则）**
## **什么是三法则？**

在 C++11 之前，还没有移动构造和移动赋值。

对于需要自行管理资源的类，如果必须自定义下面三个函数中的一个，通常也需要考虑另外两个。

这三个函数分别负责：

|函数|资源管理职责|
|---|---|
|析构函数|释放自身拥有的资源|
|拷贝构造函数|创建新对象时正确处理资源拷贝|
|拷贝赋值运算符|更新已有对象时正确处理新旧资源|
## **为什么需要遵循三法则？**

看下面这段代码：

```
class ImageBuffer
{
private:
    int* data_;

public:
    ImageBuffer()
        : data_(new int[100])
    {
    }

    ~ImageBuffer()
    {
        delete[] data_;
    }
};
```

虽然我们已经编写了析构函数，但还没有处理拷贝操作。

如果执行：

```
ImageBuffer a;

ImageBuffer b = a;
```

就会出现之前学习过的浅拷贝问题。

如果执行：

```
ImageBuffer a;
ImageBuffer b;

b = a;
```

问题会更加严重：

- `b` 原来拥有的内存地址丢失，造成内存泄漏。
    
- `a` 和 `b` 指向同一块内存。
    
- 两个对象析构时可能重复释放同一块内存。
![[Pasted image 20261223205959.png]]
因此，三法则提醒我们：不能只考虑资源的释放，还需要考虑资源如何被拷贝。

注意，三法则不是要求所有类都必须手动实现这三个函数。如果某个类不允许被拷贝，也可以明确禁止拷贝操作。
## **从三法则到五法则**

C++11 引入移动语义之后，在原来的三法则基础上增加了：

```
// 移动构造函数
ImageBuffer(ImageBuffer&& other) noexcept;

// 移动赋值运算符
ImageBuffer& operator=(ImageBuffer&& other) noexcept;
```

于是形成了五法则。
![[Pasted image 20261223210030.png]]
第四阶段我们编写的 `ImageBuffer` 就是一个实现了五法则的教学示例。

## **8.5 为什么自己编写析构函数后，还需要考虑移动操作？**

这是一个比较常见的面试知识点。

如果一个类用户声明了析构函数，编译器就不会再为它隐式声明移动构造函数和移动赋值运算符。

例如：

```
class ImageBuffer
{
public:
    ~ImageBuffer()
    {
    }
};
```

即使这个析构函数什么也没做，也会影响编译器隐式生成移动操作。

如果该类仍然具有可用的拷贝构造函数，那么：

```
ImageBuffer a;

ImageBuffer b = std::move(a);
```

就可能匹配拷贝构造函数，而不是移动构造函数。

这也是为什么之前反复强调：

**使用 std::move 不代表一定发生资源移动。**

现阶段不需要背诵编译器生成特殊成员函数的所有规则，重点理解自定义特殊成员函数可能影响其他特殊成员函数的自动生成。
## **= default 与 = delete**

这两个语法在现代 C++ 工程中非常常见。
## `= default`**：使用编译器提供的默认实现**

假设有一个简单的相机配置类：

```
class CameraConfig
{
private:
    int exposure_ = 100;

    int gain_ = 20;

public:
    CameraConfig() = default;

    ~CameraConfig() = default;

    CameraConfig(const CameraConfig&) = default;

    CameraConfig& operator=(const CameraConfig&) = default;

    CameraConfig(CameraConfig&&) = default;

    CameraConfig& operator=(CameraConfig&&) = default;
};
```

这里的：

```
CameraConfig(const CameraConfig&) = default;
```

表示明确要求使用编译器提供的默认拷贝构造实现。

而不是自己编写：

```
CameraConfig(const CameraConfig& other)
    : exposure_(other.exposure_),
      gain_(other.gain_)
{
}
```

不过需要注意，`= default` 并不会自动实现资源深拷贝。

如果类中拥有裸指针，默认拷贝仍然只是复制指针地址。
## `= delete`**：禁止某个函数被使用**

假设我们编写一个相机设备管理类。

每个对象独立管理一个相机设备，不希望随意复制对象，否则可能导致同一个设备资源被重复关闭。

可以这样设计：

```
class CameraDevice
{
public:
    CameraDevice() = default;

    CameraDevice(const CameraDevice&) = delete;

    CameraDevice& operator=(const CameraDevice&) = delete;
};
```

现在：

```
CameraDevice camera1;
```

正确。

但是：

```
CameraDevice camera2 = camera1;
```

编译错误，因为拷贝构造函数被禁止了。

```
CameraDevice camera3;

camera3 = camera1;
```

同样编译错误，因为拷贝赋值运算符被禁止了。

这是一种比依赖开发者自觉避免复制更加可靠的设计方式。
## **联系之前学习的 unique_ptr**

Day 5 中我们学习过：

```
auto p1 = std::make_unique<int>(100);

auto p2 = p1;  // 编译错误
```

为什么无法复制？

因为 `std::unique_ptr` 不允许拷贝，它体现的就是独占所有权。

可以将其接口简化理解为：

```
UniquePtr(const UniquePtr&) = delete;

UniquePtr& operator=(const UniquePtr&) = delete;
```

但它允许移动：

```
auto p2 = std::move(p1);
```

这就是通过类的接口设计，让编译器强制执行资源所有权规则。

| 写法          | 作用             |
| ----------- | -------------- |
| `= default` | 请求使用编译器提供的默认实现 |
| `= delete`  | 禁止调用该函数        |
| 自己编写函数体     | 自定义函数行为        |
## **Rule of Zero（零法则，重点）**
## **为什么现代 C++ 推荐零法则？**

回顾我们的 `ImageBuffer` 类。

为了管理动态内存：

```
unsigned char* data_;
```

我们编写了五个特殊成员函数。

但是，我们之前已经学习过 `std::vector`。

它本身就能够：

- 自动分配内存。
    
- 自动释放内存。
    
- 支持拷贝操作。
    
- 支持移动操作。
    
- 管理元素数量。
    
- 提供越界检查接口。
    

既然如此，为什么还要重新手动实现这些功能呢？

我们可以利用 `vector` 管理图像内存。

原来的私有成员：

```
std::size_t size_;

unsigned char* data_;
```

替换为：

```
std::vector<unsigned char> data_;
```

这样就不需要单独保存 `size_`，也不需要手动管理内存。
![[Pasted image 20261223210134.png]]
这就是零法则：

**尽可能使用已经能够正确管理资源的类型作为成员变量，让业务类不需要自定义析构、拷贝和移动操作。**
## **综合实践：使用零法则重构 ImageBuffer**

这次仍然按照之前分步骤修改的方式进行。
### **第一步：修改成员变量**
```
class ImageBuffer
{
private:
    std::vector<unsigned char> data_;
};
```

现在 `data_` 不再是裸指针，而是一个能够自动管理动态内存的容器对象。
### **第二步：修改构造函数**

原本需要手动申请内存：

```
ImageBuffer(std::size_t size)
    : size_(size),
      data_(new unsigned char[size]{})
{
}
```

现在只需要：

```
explicit ImageBuffer(std::size_t size)
    : data_(size)
{
}
```

`vector` 会创建指定数量的元素，在当前示例中这些像素初始值为零。

这里的 `explicit` 用于避免整数被隐式转换为 `ImageBuffer` 对象。
### **第三步：修改像素访问函数**

```
void setPixel(std::size_t index, unsigned char value)
{
    data_.at(index) = value;
}
```

在第六阶段学习异常处理时，我们曾经手动检查下标是否合法。

现在直接使用 `at()` 即可。当下标越界时，它会抛出 `std::out_of_range`。
### **第四步：获取大小和地址**

```
std::size_t getSize() const
{
    return data_.size();
}
```

```
const unsigned char* getData() const
{
    return data_.data();
}
```

不需要自己维护额外的大小变量。
### **第五步：删除手动实现的资源管理函数**

以下五个函数都不需要自己编写了：

- 析构函数
    
- 拷贝构造函数
    
- 拷贝赋值运算符
    
- 移动构造函数
    
- 移动赋值运算符
    

编译器生成的对应操作会调用 `vector` 自身正确实现的资源管理操作。
## **完整代码**

```
#include <iostream>
#include <vector>
#include <cstddef>
#include <utility>
#include <stdexcept>

class ImageBuffer
{
private:
    std::vector<unsigned char> data_;

public:
    // 普通构造函数
    explicit ImageBuffer(std::size_t size)
        : data_(size)
    {
    }

    // 修改像素
    void setPixel(std::size_t index, unsigned char value)
    {
        data_.at(index) = value;
    }

    // 获取像素
    unsigned char getPixel(std::size_t index) const
    {
        return data_.at(index);
    }

    // 获取缓冲区大小
    std::size_t getSize() const
    {
        return data_.size();
    }

    // 获取数据地址
    const unsigned char* getData() const
    {
        return data_.data();
    }

    // 输出像素数据
    void print() const
    {
        for (auto pixel : data_)
        {
            std::cout << static_cast<int>(pixel)
                      << ' ';
        }

        std::cout << '\n';
    }
};

int main()
{
    // 1. 创建图像
    ImageBuffer a(4);

    a.setPixel(0, 10);
    a.setPixel(1, 20);
    a.setPixel(2, 30);
    a.setPixel(3, 40);

    // 2. 验证深拷贝
    ImageBuffer b = a;

    b.setPixel(0, 100);

    std::cout << "a: ";
    a.print();

    std::cout << "b: ";
    b.print();

    // 3. 验证移动构造
    const auto* oldData = a.getData();

    ImageBuffer c = std::move(a);

    std::cout << "c: ";
    c.print();

    std::cout << std::boolalpha;

    std::cout << "Same buffer: "
              << (oldData == c.getData())
              << '\n';

    // 4. 验证拷贝赋值
    ImageBuffer d(2);

    d = b;

    std::cout << "d: ";
    d.print();

    // 5. 验证异常处理
    try
    {
        d.setPixel(100, 255);
    }
    catch (const std::out_of_range&)
    {
        std::cout << "Pixel index out of range\n";
    }

    return 0;
}
```

编译运行：

```
g++ -std=c++17 -Wall -Wextra -g day07_rule_zero.cpp -o day07_rule_zero

./day07_rule_zero
```

预期输出：

```
a: 10 20 30 40
b: 100 20 30 40
c: 10 20 30 40
Same buffer: true
d: 100 20 30 40
Pixel index out of range
```
## **为什么这个版本不需要手动释放资源？**

当 `ImageBuffer` 对象被销毁时，编译器生成的析构函数会调用成员变量 `data_` 的析构函数。

`vector` 的析构函数负责释放其管理的动态内存。
![[Pasted image 20261223210357.png]]
这其实就是 RAII 思想。

通过零法则，可以看到 C++ 标准库如何帮助我们减少手动资源管理代码，以及由此产生的 Bug。
## **使用 unique_ptr 实现零法则**

除了 `vector`，智能指针也可以帮助类自动管理资源。

例如：

```
#include <memory>

class CameraDevice
{
private:
    std::unique_ptr<int> resource_;

public:
    CameraDevice()
        : resource_(std::make_unique<int>(100))
    {
    }
};
```

这个类同样没有手动编写析构函数、拷贝构造和移动构造。

但是与前面的 `vector` 版本存在一个重要区别。

```
CameraDevice a;

CameraDevice b = a;  // 编译错误
```

因为成员变量 `unique_ptr` 不支持拷贝，所以该类的隐式拷贝构造函数也会被定义为删除的。

下面的操作则是允许的：

```
CameraDevice b = std::move(a);
```

因为 `unique_ptr` 支持移动，编译器生成的移动操作可以转移其所有权。

|成员变量类型|默认拷贝效果|默认移动效果|自动释放资源|
|---|---|---|---|
|裸指针|复制地址|复制地址|否|
|`std::vector`|复制元素|转移容器资源|是|
|`std::unique_ptr`|禁止拷贝|转移独占所有权|是|
|`std::shared_ptr`|共享所有权|转移智能指针的所有权份额|是|

所以在设计一个类之前，我们应该首先考虑它的资源所有权关系，再选择合适的成员类型。
## **三个法则总结**

|对比项|Rule of Three|Rule of Five|Rule of Zero|
|---|---|---|---|
|中文名称|三法则|五法则|零法则|
|主要关注|析构与拷贝|析构、拷贝与移动|避免手动管理资源|
|典型使用场景|传统 C++ 资源管理类|现代 C++ 自定义资源管理类|现代 C++ 业务类|
|核心思想|正确处理资源复制和释放|兼顾资源复制和转移|利用标准库或 RAII 组件管理资源|

**实际开发中，优先考虑零法则；确实需要自行封装底层资源时，再考虑五法则。**

## **原理思考题（重点）**

假设存在下面这个类：

```
class ImageBuffer
{
private:
    std::vector<unsigned char> data_;

public:
    ImageBuffer(std::size_t size)
        : data_(size)
    {
    }
};
```

然后执行：

```
ImageBuffer a(100);

ImageBuffer b = a;

ImageBuffer c = std::move(a);
```

请回答：

1. 虽然没有手动编写析构函数，为什么内存仍然能够自动释放？
    
2. `b` 和 `a` 在拷贝完成时，是否拥有各自独立的图像缓冲区？
    
3. `c` 的创建调用了哪种构造函数？
    
4. 如果将 `vector` 成员替换为 `std::unique_ptr<unsigned char[]>`，并相应修改构造函数，那么 `ImageBuffer b = a;` 还能编译吗？为什么？
    
5. Rule of Zero 相比之前手动实现 Rule of Five 的方式，有什么优势？

1.编译器隐式生成的析构函数会调用 `vector` 成员的析构函数，从而自动释放内存
2.是
3.移动构造
4.由于 `unique_ptr` 禁止拷贝，包含它的 `ImageBuffer` 类的默认拷贝操作也会被定义为删除的。
5.不用自己管理资源的释放，减少了bug

# **第九阶段：现代 C++ 综合项目实践**
## **一、项目升级路线**

1. **升级检测状态**
    
    使用 enum class 替代 bool，修改相关业务逻辑。
2. **引入检测引擎与异常处理**
    
    区分检测执行失败和产品不合格。
3. **使用移动语义优化数据传递**
    
    优化 addRecord() 接口，理解记录的拷贝和移动。
4. **使用模板封装通用查询**
    
    减少重复的筛选和统计代码。
5. **功能整合与代码审查**
    
    检查资源管理、生命周期、告警与异常处理。
## **实践第一步：升级检测状态**

### **1.1 回顾 Day 6 的项目架构**
![[Pasted image 20261225003810.png]]
当前，我们的系统只能表示检测合格和不合格。

现在需要进一步区分检测异常与检测超时。
### **1.2 修改数据结构**

在原来的 `InspectionRecord` 前面增加枚举：

```
enum class InspectionStatus
{
    OK,
    NG,
    ERROR,
    TIMEOUT
};
```

原来的结构体：

```
struct InspectionRecord
{
    int id;
    std::string product;
    bool ok;
    int duration;
};
```

修改为：

```
struct InspectionRecord
{
    int id;
    std::string product;
    InspectionStatus status;
    int duration;
};
```
为了减少重复编写较长的枚举类型名称，我们还可以定义类型别名：

```
using Status = InspectionStatus;
```

现在就可以使用：

```
Status::OK
Status::NG
Status::ERROR
Status::TIMEOUT
```

而不需要每次书写完整的 `InspectionStatus`。
## **1.3 修改 printRecord() 函数**

之前输出检测结果时使用：

```
(r.ok ? "OK" : "NG")
```

但是现在有四种状态，不能再使用原来的二选一逻辑。

增加之前第五阶段学习过的枚举转换函数：

```
const char* statusToString(Status status)
{
    switch (status)
    {
        case Status::OK:
            return "OK";

        case Status::NG:
            return "NG";

        case Status::ERROR:
            return "ERROR";

        case Status::TIMEOUT:
            return "TIMEOUT";
    }

    return "UNKNOWN";
}
```

修改 `printRecord()`：

```
void printRecord(const InspectionRecord& r)
{
    std::cout << r.id << ' '
              << r.product << ' '
              << statusToString(r.status) << ' '
              << r.duration << "ms\n";
}
```

到这里，我们完成了数据结构与输出函数的升级。
## **1.4 修改统计功能**

以前 `countNG()` 是这样写的：

```
std::size_t countNG() const
{
    return std::count_if(
        records_.begin(),
        records_.end(),
        [](const InspectionRecord& r)
        {
            return !r.ok;
        }
    );
}
```

现在可以直接改成：

```
return r.status == Status::NG;
```

但是我们有四种检测状态，如果每种状态都单独编写一个统计函数，会产生重复代码。

因此，利用 Day 6 学习过的 Lambda 捕获机制，封装一个新的成员函数：

```
std::size_t countByStatus(Status target) const
{
    return std::count_if(
        records_.begin(),
        records_.end(),
        [target](const InspectionRecord& r)
        {
            return r.status == target;
        }
    );
}
```

调用方式：

```
system.countByStatus(Status::OK);

system.countByStatus(Status::NG);

system.countByStatus(Status::ERROR);
```
![[Pasted image 20261225005027.png]]
为了兼容之前的代码，我们也可以保留原来的 `countNG()` 成员函数。

不过不再重复编写 STL 算法，而是直接复用新接口：

```
std::size_t countNG() const
{
    return countByStatus(Status::NG);
}
```

同样可以封装：

```
std::size_t countOK() const
{
    return countByStatus(Status::OK);
}
```

这是一种很常见的工程开发方式：**提取通用逻辑，再提供方便业务调用的专用接口。**
## **1.5 修改良品率计算**

之前 Day 6 的代码是：

```
auto okCount = getTotalCount() - countNG();
```

现在这种计算方式已经不准确，因为总记录中还包含 ERROR 和 TIMEOUT。

例如：

|状态|数量|
|---|---|
|OK|3|
|NG|2|
|ERROR|1|
|TIMEOUT|2|
|总数|8|

如果仍然采用总数减去 NG，就会错误地认为 OK 数量是 6。

我们暂时约定只对具有有效判定结果的记录计算良品率。

![[Pasted image 20261225005240.png]]
修改函数：

```
double getPassRate() const
{
    auto okCount = countByStatus(Status::OK);

    auto ngCount = countByStatus(Status::NG);

    auto validCount = okCount + ngCount;

    if (validCount == 0)
    {
        return 0.0;
    }

    return 100.0 * okCount / validCount;
}
```
## **1.6 修改连续 NG 告警逻辑**

原来的代码：

```
if (!r.ok)
{
    ++consecutiveNG;
}
else
{
    consecutiveNG = 0;
}
```

现在需要重新判断：

当检测出现 ERROR 或 TIMEOUT 时，是否应该增加连续 NG 数量？

不应该。因为设备执行异常并不意味着产品本身不合格。

在当前教学项目中，我们约定：

|检测状态|连续 NG 计数操作|
|---|---|
|NG|加 1|
|OK|清零|
|ERROR|清零，并输出异常提示|
|TIMEOUT|清零，并输出超时提示|

也就是说，任何非 NG 状态都会中断本轮连续 NG 计数。

修改回调：

```
system.setCallback(
    [&consecutiveNG, &alarmCount, alarmThreshold]
    (const InspectionRecord& r)
    {
        printRecord(r);

        if (r.status == Status::NG)
        {
            ++consecutiveNG;
        }
        else
        {
            consecutiveNG = 0;
        }

        if (r.status == Status::ERROR)
        {
            std::cout << "Inspection error\n";
        }
        else if (r.status == Status::TIMEOUT)
        {
            std::cout << "Inspection timeout\n";
        }

        if (consecutiveNG == alarmThreshold)
        {
            ++alarmCount;

            std::cout << "ALARM\n";
        }
    }
);
```
# **二、第一步完整教学代码**

为了让你先理解状态升级过程，这个版本暂时省略 Day 6 的筛选和排序函数。你可以在自己的原有程序上修改，继续保留已经实现的功能。

创建 `day07_inspection.cpp`：

```
#include <iostream>
#include <string>
#include <vector>
#include <algorithm>
#include <functional>
#include <utility>
#include <cstddef>

enum class InspectionStatus
{
    OK,
    NG,
    ERROR,
    TIMEOUT
};

using Status = InspectionStatus;

struct InspectionRecord
{
    int id;
    std::string product;
    Status status;
    int duration;
};

const char* statusToString(Status status)
{
    switch (status)
    {
        case Status::OK:
            return "OK";

        case Status::NG:
            return "NG";

        case Status::ERROR:
            return "ERROR";

        case Status::TIMEOUT:
            return "TIMEOUT";
    }

    return "UNKNOWN";
}

void printRecord(const InspectionRecord& r)
{
    std::cout << r.id << ' '
              << r.product << ' '
              << statusToString(r.status) << ' '
              << r.duration << "ms\n";
}

class InspectionSystem
{
public:
    using Callback =
        std::function<void(const InspectionRecord&)>;

private:
    std::vector<InspectionRecord> records_;

    Callback callback_;

public:
    void setCallback(Callback cb)
    {
        callback_ = std::move(cb);
    }

    void addRecord(const InspectionRecord& record)
    {
        records_.push_back(record);
        if (callback_)
        {
            callback_(record);
        }
    }

    std::size_t getTotalCount() const
    {
        return records_.size();
    }

    std::size_t countByStatus(Status target) const
    {
        return std::count_if(
            records_.begin(),
            records_.end(),
            [target](const InspectionRecord& r)
            {
                return r.status == target;
            }
        );
    }

    std::size_t countNG() const
    {
        return countByStatus(Status::NG);
    }

    std::size_t countOK() const
    {
        return countByStatus(Status::OK);
    }

    double getPassRate() const
    {
        auto validCount = countOK() + countNG();

        if (validCount == 0)
        {
            return 0.0;
        }

        return 100.0 * countOK() / validCount;
    }

    void printAll() const
    {
        for (const auto& r : records_)
        {
            printRecord(r);
        }
    }
};

int main()
{
    int consecutiveNG = 0;
    int alarmCount = 0;
    int alarmThreshold = 3;

    InspectionSystem system;

    // 注册回调
    system.setCallback(
        [&consecutiveNG, &alarmCount, alarmThreshold]
        (const InspectionRecord& r)
        {
            printRecord(r);

            if (r.status == Status::NG)
            {
                ++consecutiveNG;
            }
            else
            {
                consecutiveNG = 0;
            }

            if (r.status == Status::ERROR)
            {
                std::cout << "Inspection error\n";
            }
            else if (r.status == Status::TIMEOUT)
            {
                std::cout << "Inspection timeout\n";
            }

            if (consecutiveNG == alarmThreshold)
            {
                ++alarmCount;

                std::cout << "ALARM\n";
            }
        }
    );

    // 添加模拟检测记录
    system.addRecord({1, "A", Status::OK, 120});
    system.addRecord({2, "A", Status::NG, 180});
    system.addRecord({3, "A", Status::NG, 250});
    system.addRecord({4, "A", Status::ERROR, 50});
    system.addRecord({5, "A", Status::NG, 220});
    system.addRecord({6, "A", Status::NG, 260});
    system.addRecord({7, "A", Status::NG, 310});
    system.addRecord({8, "A", Status::TIMEOUT, 500});
    system.addRecord({9, "A", Status::OK, 150});

    // 输出统计结果
    std::cout << "\n=== Statistics ===\n";

    std::cout << "Total: "
              << system.getTotalCount() << '\n';

    std::cout << "OK count: "
              << system.countOK() << '\n';

    std::cout << "NG count: "
              << system.countNG() << '\n';

    std::cout << "Error count: "
              << system.countByStatus(Status::ERROR)
              << '\n';

    std::cout << "Timeout count: "
              << system.countByStatus(Status::TIMEOUT)
              << '\n';

    std::cout << "Pass rate: "
              << system.getPassRate() << "%\n";

    std::cout << "Alarm count: "
              << alarmCount << '\n';

    return 0;
}
```

编译运行：

```
g++ -std=c++17 -Wall -Wextra -g day07_inspection.cpp -o day07_inspection

./day07_inspection
```

预期输出：

```
1 A OK 120ms
2 A NG 180ms
3 A NG 250ms
4 A ERROR 50ms
Inspection error
5 A NG 220ms
6 A NG 260ms
7 A NG 310ms
ALARM
8 A TIMEOUT 500ms
Inspection timeout
9 A OK 150ms

=== Statistics ===
Total: 9
OK count: 2
NG count: 5
Error count: 1
Timeout count: 1
Pass rate: 28.5714%
Alarm count: 1
```
# **三、联系刚刚学习的 Rule of Zero**

观察当前的 `InspectionSystem` 类。

```
private:
    std::vector<InspectionRecord> records_;

    Callback callback_;
```

我们有没有手动编写析构函数？

没有。

有没有手动编写拷贝构造和移动构造？

也没有。

因为 `vector` 和 `std::function` 都已经具备相应的资源管理能力。

在当前这个简单设计中，我们不需要为了资源释放而手动实现特殊成员函数。这就是零法则在业务类中的实际应用。

不过，资源能够自动管理，并不代表这个类就一定适合随意复制。例如，复制系统对象时也会复制其中的回调，而回调可能仍然引用外部的计数变量。是否允许复制整个系统，还需要根据后续业务设计决定。























































