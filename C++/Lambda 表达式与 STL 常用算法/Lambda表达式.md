---
掌握状态: 熟悉
最近复习日期: 2026-12-20
复习日期: 2026-12-27
复习次数: 1
复习间隔: 7
---
## 为什么需要lambda表达式

先不讲 Lambda 的语法，而是从它到底解决了什么问题开始。
## **假设不使用 Lambda**

现在有三个质检需求。

**需求1：统计不合格产品数量。**

```c
int count = 0;

for (const auto& record : records)
{
    if (!record.ok)
    {
        count++;
    }
}
```

**需求2：统计检测耗时超过 200ms 的产品数量。**

```c
int count = 0;

for (const auto& record : records)
{
    if (record.duration > 200)
    {
        count++;
    }
}
```

**需求3：统计型号为 A01 的产品数量。**

```c
int count = 0;

for (const auto& record : records)
{
    if (record.product == "A01")
    {
        count++;
    }
}
```

你仔细观察这三段代码，会发现只有一个地方发生了变化：**if 里面的判断条件。**

int count = 0;  

for (const auto& record : records){

　if (

==🟡不同的判断条件==

)

　{count++;}}

黄色部分是变化的业务逻辑，其余部分都是重复的统计逻辑。

那么，我们能不能将不变的部分封装起来，只把变化的部分传进去呢？
## **从传递数据到传递行为**

以前我们学习普通函数时，可以通过参数传递数据。

```
int add(int a, int b)
{
    return a + b;
}
```

调用函数：

```
add(10, 20);
```

这里传递的是两个整数。

但是对于质检系统中的统计功能，我们希望传递的不是一个整数，而是一个**判断规则**。

例如：

- 帮我统计产品，但判断规则是“不合格”。
    
- 帮我统计产品，但判断规则是“耗时超过 200ms”。
    
- 帮我统计产品，但判断规则是“型号为 A01”。

Lambda 就可以用来表达并传递这样的规则。
## **C++ 已经帮我们写好了统计函数**

C++ 标准库中的 `std::count_if` 就是一个通用的条件统计函数。

它接受三个参数：

- 从哪里开始统计。
    
- 到哪里结束统计。
    
- 按照什么规则统计。

第三个参数就可以使用 Lambda。

```
int count = std::count_if(
    records.begin(),
    records.end(),
    [](const InspectionRecord& record)
    {
        return !record.ok;
    }
);
```

**std::count_if**

负责遍历、判断和累加数量

records.begin()

起始位置

records.end()

结束位置

Lambda

判断规则

其中：

```
[](const InspectionRecord& record)
{
    return !record.ok;
}
```

可以暂时把它理解为一个没有名字的小函数。

`count_if` 每遍历到一条记录，就调用一次这个小函数。如果返回 `true`，就将统计数量加一。

切换不同的 Lambda 判断规则
统计不合格产品
```c
[](const InspectionRecord& record)  
{  
	return !record.ok;  
}
```
统计耗时超过 200ms 的产品
```c
[](const InspectionRecord& record)  
{  
	return record.duration > 200; 
}
```
统计 A01 型号产品
```c
[](const InspectionRecord& record)  
{  
	return record.product == "A01"; 
}
```
切换需求时，遍历统计的过程完全不需要改变，只需要更换 Lambda 表达式即可。

这就是**将通用算法与具体业务逻辑分离**。[[开发原则#通用算法与具体业务逻辑分离]]
## **那我为什么不直接定义一个普通函数呢？**

当然可以！

例如，先定义一个普通函数：

```
bool isNG(const InspectionRecord& record)
{
    return !record.ok;
}
```

然后把这个函数传给 `count_if`：

```
int count = std::count_if(
    records.begin(),
    records.end(),
    isNG
);
```

这与前面的 Lambda 写法，在这里实现的功能是一样的。

但是，如果这个判断规则只使用一次，我们就没有必要专门为它定义一个有名字的函数，可以直接在需要使用的地方编写 Lambda。

另外，Lambda 还可以通过[[#捕获机制作用]]直接使用外部的局部变量(接下来马上说其作用)，这也是它相比普通函数非常实用的一个特点。

## **总结三种方式的区别**

| 方式             | 特点              |
| -------------- | --------------- |
| `for` + `if`   | 自己编写遍历过程和判断规则   |
| 标准库算法 + 普通函数   | 使用现成算法，单独定义判断函数 |
| 标准库算法 + Lambda | 使用现成算法，就地编写判断规则 |

**Lambda 并不是为了实现以前无法实现的功能，而是为了更加方便地定义和传递行为。**

一句话：

以前我们给函数传递的是**数据**，现在我们也可以借助 Lambda 给函数传递一段**待执行的逻辑**。

## 捕获机制作用

lambda 的捕获机制最大的作用是：**让一个函数不仅能够接收参数，还能够记住它所在环境中的变量。**

假设你想从一个数组中筛选出大于 `limit` 的元素。

```
int limit = 5;
vector<int> nums = {2, 4, 6, 8, 10};
```

### **1. 使用普通函数**

```
bool check(int x) {
    return x > limit;  // 报错，无法访问外部的局部变量
}
```

普通函数无法直接访问另一个函数内部的局部变量。

你当然可以增加一个参数：

```
bool check(int x, int limit) {
    return x > limit;
}
```

但是，假如你使用 STL 中的 `count_if`：

```
count_if(nums.begin(), nums.end(), check);
```

`count_if` 每次只会给 `check` 传入一个元素，并不会传入 `limit`，因此这样也不行。

### **2. 使用 Lambda 捕获**

```
int count = count_if(nums.begin(), nums.end(),
    [limit](int x) {
        return x > limit;
    }
);
```

其中 `[limit]` 就是捕获，让 Lambda 自己记住 `limit` 的值。
### **3. 本质上的区别**

- **参数** `()`：由调用函数的人提供的数据。
    
- **捕获** `[]`：从定义函数时所在的环境中获取的数据。
    

所以，捕获机制特别适合需要把函数传递给其他函数，但又需要使用自己当前的局部变量的场景。

它并不是让 C++ 实现原来无法实现的功能，而是让原本需要额外编写类、函数对象等代码才能实现的功能，变得更加简单、自然。
# **Lambda 基本语法**

## **完整语法**

今天主要使用如下形式：

```
[捕获列表](参数列表) mutable -> 返回值类型
{
    函数体
}
```
![[Pasted image 20261219141806.png]]


`mutable`、返回值类型等部分均可根据需要省略。

例如：

```
auto add = [](int a, int b) -> int
{
    return a + b;
};
```

也可以简化为：

```
auto add = [](int a, int b)
{
    return a + b;
};
```

编译器可以自动推导返回值类型。
## **第一个完整程序**

创建 `lambda_basic.cpp`：

```
#include <iostream>

int main()
{
    auto add = [](int a, int b)
    {
        return a + b;
    };

    auto isOK = [](int score)
    {
        return score >= 80;
    };

    std::cout << add(10, 20) << '\n';

    std::cout << std::boolalpha;
    std::cout << isOK(85) << '\n';
    std::cout << isOK(60) << '\n';

    return 0;
}
```

编译：

```
g++ -std=c++17 -Wall -Wextra lambda_basic.cpp -o lambda_basic
```

运行：

```
./lambda_basic
```

预期输出：

```
30
true
false
```

这里要区分两个过程：

```
auto add = [](int a, int b)
{
    return a + b;
};
```

这行代码是创建一个 Lambda 闭包对象，并没有执行函数体。

```
add(10, 20);
```

这行代码才是调用该对象，执行函数体。
# **Lambda 的变量捕获**

捕获是今天最重要的知识点。尤其是后面进入 Qt 多线程编程时，捕获方式会直接影响程序是否安全。

## **4.1 不捕获** `[]`

```
int threshold = 200;

auto judge = [](int duration)
{
    return duration > threshold; // 编译错误
};
```

`threshold` 是外部局部变量，而 Lambda 没有捕获它，因此无法直接使用。

可以将其通过参数传递进去：

```
auto judge = [](int duration, int threshold)
{
    return duration > threshold;
};

judge(250, 200);
```

也可以使用捕获。

## **4.2 值捕获** `[变量名]`

值捕获是在创建 Lambda 时，将变量的值复制到闭包对象中。

```
int threshold = 200;

auto judge = [threshold](int duration)
{
    return duration > threshold;
};

threshold = 300;

std::cout << judge(250);
```

输出：

```
1
```

为什么不是 0？

因为 Lambda 创建时保存的阈值是 200，之后外部变量变为 300，不影响已经保存的副本。

项目中适合使用值捕获的场景：

- 固定某次检测使用的阈值。
    
- 保存当前产品编号。
    
- 保存某次任务的必要配置。
    
- 避免回调依赖即将销毁的局部变量。

注意：如果捕获的是指针，复制的只是指针地址，而不是指针指向的整个对象。
## **引用捕获** `[&变量名]`

引用捕获不会复制变量的值，而是通过引用访问原来的变量。

```
int threshold = 200;

auto judge = [&threshold](int duration)
{
    return duration > threshold;
};

threshold = 300;

std::cout << judge(250);
```

输出：

```
0
```

这次使用的是外部变量修改后的值 300。
![[Pasted image 20261219143258.png]]
引用捕获也可以修改外部变量：

```
int ngCount = 0;

auto recordNG = [&ngCount]()
{
    ++ngCount;
};

recordNG();
recordNG();

std::cout << ngCount;
```

输出：

```
2
```
## **4.5 默认捕获与混合捕获**

|捕获方式|含义|
|---|---|
|`[]`|不捕获外部局部变量|
|`[x]`|按值捕获 x|
|`[&x]`|按引用捕获 x|
|`[=]`|按值隐式捕获需要捕获的变量|
|`[&]`|按引用隐式捕获需要捕获的变量|
|`[x, &y]`|x 按值捕获，y 按引用捕获|
|`[=, &y]`|默认值捕获，y 除外|
|`[&, x]`|默认引用捕获，x 除外|

例如：

```
int threshold = 200;
int slowCount = 0;

auto judge = [threshold, &slowCount](int duration)
{
    if (duration > threshold)
    {
        ++slowCount;
    }
};

judge(250);
judge(100);
judge(300);
```

最终 `slowCount` 为 2。

这里推荐使用显式捕获：

```
[threshold, &slowCount]
```

而不是直接写：

```
[&]
```

因为显式捕获可以让阅读代码的人清楚知道哪些变量被复制、哪些变量可能被修改，尤其有利于大型工程和异步代码的维护。

需要注意，默认捕获并不是无条件复制作用域中所有变量，而是根据 Lambda 中对变量的使用进行隐式捕获。

## **mutable 关键字**

默认情况下，Lambda 不能修改它按值捕获的普通变量副本。

```
int count = 0;

auto func = [count]()
{
    ++count;  // 编译错误
};
```

如果确实需要修改副本，就使用 `mutable`。

```
#include <iostream>

int main()
{
    int count = 0;

    auto func = [count]() mutable
    {
        ++count;
        std::cout << "Inside: " << count << '\n';
    };

    func();
    func();
    func();

    std::cout << "Outside: " << count << '\n';

    return 0;
}
```

输出：

```
Inside: 1
Inside: 2
Inside: 3
Outside: 0
```

注意两点：

1. Lambda 内部维护的副本可以在多次调用之间保留状态。
    
2. `mutable` 不会把值捕获变成引用捕获，外部 `count` 仍然是 0。
    

在后面的闭包原理中，就能理解为什么会有这种限制。













