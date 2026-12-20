---
掌握状态: 模糊
最近复习日期: 2026-12-20
复习日期: 2026-12-23
复习次数: 1
复习间隔: 3
最近学习日期: 2026-12-21
---
## **什么是回调函数？**

假设已经设计了一个检测引擎。

每次检测完成后，需要执行以下操作：

- 更新 UI 显示。
    
- 打印检测结果。
    
- 保存日志。
    
- 通知其他模块。

如果让检测引擎内部直接实现这些功能，检测模块就会和其他模块严重耦合。

回调机制可以解决这个问题。
![[Pasted image 20261219155536.png]]
所谓回调，就是：

**我先把一个可调用对象交给你，等某个条件满足或者某项任务完成后，由你来调用它。**

注意，回调不一定是异步的。同步函数调用中同样可以存在回调。
## **std::function 是什么？**

`std::function` 是 C++ 标准库提供的通用可调用对象包装器。

它可以保存具有兼容调用签名的：

- 普通函数。
    
- 函数指针。
    
- 函数对象。
    
- 可以复制的 Lambda 闭包对象，包括有捕获的 Lambda。

需要包含头文件：

```
#include <functional>
```

基本语法：

```
std::function<返回值类型(参数类型列表)> 变量名;
```

例如：

```
std::function<void(int)> callback;
```

含义是声明一个可以保存可调用对象的包装器，调用时接收一个 `int` 参数，返回 `void`。
## **6.3 完整回调示例**

创建 `callback.cpp`：

```
#include <iostream>
#include <functional>

using Callback = std::function<void(bool)>;

void inspect(int score, const Callback& callback)
{
    // 模拟执行检测
    bool ok = score >= 80;

    // 检测结束后执行回调
    if (callback)
    {
        callback(ok);
    }
}

int main()
{
    int ngCount = 0;

    auto onFinished = [&ngCount](bool ok)
    {
        if (ok)
        {
            std::cout << "Inspection OK\n";
        }
        else
        {
            ++ngCount;
            std::cout << "Inspection NG\n";
        }
    };

    inspect(90, onFinished);
    inspect(60, onFinished);
    inspect(70, onFinished);

    std::cout << "NG count: " << ngCount << '\n';

    return 0;
}
```

编译运行：

```
g++ -std=c++17 -Wall -Wextra callback.cpp -o callback
./callback
```

输出：

```
Inspection OK
Inspection NG
Inspection NG
NG count: 2
```

执行过程如下：
![[Pasted image 20261219163248.png]]
检测函数只负责判断产品是否合格，具体如何处理检测结果由调用者决定。
## **std::function 常见错误**

### **错误一：签名不兼容**

```
std::function<void(int)> callback = []()
{
    std::cout << "Hello";
};
```

包装器需要一个能接收 `int` 参数的可调用对象，但这里的 Lambda 不能接收任何参数，因此编译错误。

### **错误二：调用空回调**

```
std::function<void()> callback;

callback();
```

空的 `std::function` 被调用时会抛出 `std::bad_function_call` 异常。

正确写法：

```
if (callback)
{
    callback();
}
```

### **错误三：保存移动捕获 unique_ptr 的 Lambda**

```
auto ptr = std::make_unique<int>(100);

std::function<void()> func =
    [p = std::move(ptr)]()
{
    std::cout << *p;
};
```

在 C++17 中，这通常会编译失败，因为 `std::function` 要求所保存的目标可以复制，而这个 Lambda 持有不可复制的 `unique_ptr`。

如果只是直接使用这个 Lambda，可以写成：

```
auto func = [p = std::move(ptr)]()
{
    std::cout << *p;
};
```

在工程中，`std::function` 的灵活性也可能带来额外的间接调用和内存分配开销。对于 i.MX6ULL 这种计算资源相对有限的平台，需要根据实际场景选择，不能认为它一定比函数指针更好。

# **STL 常用算法**

之前已经学习了 `vector`、迭代器和范围 for 循环。在此基础上学习四种常用算法。

使用它们时需要包含：

```
#include <algorithm>
```

算法通常不是直接接收一个容器，而是接收迭代器指定的处理范围。

```
records.begin(), records.end()
```
注意这个范围是左闭右开的，即从 `begin()` 开始，到 `end()` 之前结束。
![[Pasted image 20261219170220.png]]
## **std::sort：排序**

基本用法：

```
std::sort(vec.begin(), vec.end());
```

默认按照升序排序。

例如：

```
std::vector<int> vec = {30, 20, 50, 10, 40};

std::sort(vec.begin(), vec.end());
```

排序后：

```
10 20 30 40 50
```

如果想要降序排列，可以通过 Lambda 指定比较规则：

```
std::sort(vec.begin(), vec.end(),
    [](int a, int b)
    {
        return a > b;
    });
```

排序后：

```
50 40 30 20 10
```

### **如何理解比较函数？**

对于：

```
[](int a, int b)
{
    return a > b;
}
```

如果返回 `true`，就表示按照当前规则，`a` 应该排在 `b` 前面。

这并不是告诉 `sort` 立即交换两个元素，而是告诉它元素的先后顺序，具体排序过程由标准库负责。

**敲重点!!!!**
这里return a > b; 这个返回值是提供给sort用来判断大小的 接下来我们看find_if更有体会,是套了两层返回值    [[#**std find_if：按照条件查找**]]

### **应用到质检记录**

```
std::sort(records.begin(), records.end(),
    [](const InspectionRecord& a,
       const InspectionRecord& b)
    {
        return a.duration > b.duration;
    });
```

现在就能按照检测耗时从大到小排列质检记录了。

其中 `const InspectionRecord&` 有两个作用：

- 使用引用，避免比较时复制整个结构体。
    
- 使用 `const`，防止比较函数意外修改记录。
## **std::find_if：按照条件查找**

普通的 `std::find` 可以按照具体的值查找元素，而 `std::find_if` 可以按照自定义条件进行查找。

例如，我们要寻找第一条 NG 记录：

```
auto it = std::find_if(
    records.begin(),
    records.end(),
    [](const InspectionRecord& r)
    {
        return !r.ok;
    }
);
```

如果找到了，返回对应元素的迭代器。

如果没有找到，返回 `records.end()`。

正确使用方式：

```
if (it != records.end())
{
    std::cout << it->id << '\n';
}
else
{
    std::cout << "No NG records\n";
}
```

==🟡这里存在两层返回值：==

- **Lambda 的返回值**：`bool`，提供给 `find_if` 判断是否找到目标。
    
- **find_if 的返回值**：迭代器，交给外部的 `it`。


结合变量捕获，还可以查找指定型号的产品：

```
std::string target = "A";

auto it = std::find_if(
    records.begin(),
    records.end(),
    [target](const InspectionRecord& r)
    {
        return r.product == target;
    }
);
```

`std::find_if` 最坏情况下需要遍历整个范围，复杂度为 O(n)。

重点：它只会返回**第一个满足条件的元素**，而不是返回全部符合条件的记录。

## **std::count_if：按照条件统计数量**

统计所有 NG 记录：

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

统计所有耗时超过阈值的记录：

```
int threshold = 200;

auto slowCount = std::count_if(
    records.begin(),
    records.end(),
    [threshold](const InspectionRecord& r)
    {
        return r.duration > threshold;
    }
);
```

计算良品率：

```
auto okCount = records.size() - ngCount;

double passRate = 0.0;

if (!records.empty())
{
    passRate = 100.0 * okCount / records.size();
}
```

这里需要注意：

1. 使用 `100.0`，避免整数除法丢失小数部分。
    
2. 在进行除法之前检查容器是否为空。
    
3. `count_if` 返回的是符合条件的元素数量，并不是新的容器。
    

在实际产品中，没有检测记录时，良品率也可以显示为 `--`，避免让操作员误以为当前良品率真的为 0%。
## **std::for_each：遍历并执行操作**

以前我们使用范围 for 循环：

```
for (const auto& r : records)
{
    std::cout << r.id << '\n';
}
```

也可以使用 `std::for_each`：

```
std::for_each(
    records.begin(),
    records.end(),
    [](const InspectionRecord& r)
    {
        std::cout << r.id << '\n';
    }
);
```

如果需要在遍历过程中累计检测耗时：

```
long long totalDuration = 0;

std::for_each(
    records.begin(),
    records.end(),
    [&totalDuration](const InspectionRecord& r)
    {
        totalDuration += r.duration;
    }
);
```

这里使用的是引用捕获，因此每次执行 Lambda 都会修改外部的 `totalDuration`。

实际上，仅仅为了遍历容器时，范围 for 循环往往更清晰，没有必要为了使用 STL 算法而强行选择 `for_each`。
## **四种算法总结**

| 算法         | 作用   | 返回值或效果      | 时间复杂度      |
| ---------- | ---- | ----------- | ---------- |
| `sort`     | 排序   | 改变元素顺序      | O(n log n) |
| `find_if`  | 条件查找 | 第一个匹配的迭代器   | O(n)       |
| `count_if` | 条件统计 | 匹配数量        | O(n)       |
| `for_each` | 遍历操作 | 对每个元素执行指定操作 | O(n)       |

条件判断型 Lambda 通常称为谓词（Predicate），例如 `find_if` 和 `count_if` 所使用的返回 `bool` 的判断规则。

尝试不用背定义、用自己的话解释以下问题：

1. Lambda 的本质是什么？
    
2. Lambda 为什么需要捕获外部变量？
    
3. 为什么值捕获默认不能修改捕获的变量？
    
4. 普通函数指针与 `std::function` 有什么区别？
    
5. 为什么移动捕获能够管理 `unique_ptr`？
    
6. 回调函数如何降低模块之间的耦合？
    
7. 为什么按值捕获指针仍然可能产生悬空指针？

1.Lambda 的本质是一个具有调用运算符（也就是能通过（）调用）的闭包对象。编译器会为 Lambda 生成独特的闭包类型，捕获的数据可以保存在闭包对象中，调用 Lambda 时实际上是在执行它的 `operator()`。

2.捕获机制使 Lambda 能够使用外部局部变量，将函数行为与所需的上下文数据封装在一起。通过值捕获可以保存数据副本，通过引用捕获可以访问和修改原变量，因此特别适合回调函数和延迟执行任务。

3.Lambda 默认生成的 `operator()` 是 const 成员函数，因此不能修改按值捕获的普通变量副本。使用 mutable 可以解除这一限制，但不会改变捕获方式，也不会直接修改外部原变量。

4.普通函数指针主要保存函数地址，而 std::function 是一个通用的可调用对象包装器，可以统一管理普通函数、函数对象和符合要求的 Lambda。相比函数指针，std::function 更灵活，但可能存在额外的性能开销，因此需要根据实际业务选择。

5.unique_ptr 禁止复制，但允许移动。Lambda 通过初始化捕获和 std::move，可以将 unique_ptr 的所有权转移到闭包对象中。当闭包对象销毁时，内部的 unique_ptr 会自动释放资源，从而实现 RAII 管理。

6.回调机制可以将任务执行与结果处理分离。例如质检模块只负责保存检测结果，并在完成后调用统一的回调接口，而日志、告警等具体业务由外部注册。这样增加或修改结果处理逻辑时，不需要频繁修改质检模块内部代码，从而降低模块之间的耦合，提高可扩展性。

7.按值捕获裸指针只会复制指针地址，不会复制指针指向的对象，也不会延长对象的生命周期。如果原对象在回调执行之前被销毁，闭包中保存的指针就会成为悬空指针。因此在延迟任务和异步回调中，需要合理使用智能指针或者通过其他机制保证对象存活。



