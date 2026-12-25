---
复习日期: 2026-12-26
首次学习日期: 2026-12-25
最近学习日期: 2026-12-25
---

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
## **二、第一步完整教学代码**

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
## **三、联系刚刚学习的 Rule of Zero**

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
## **实践第二步：检测引擎与异常处理**

这一阶段除了复习异常处理，更重要的是学习一种工程设计能力：**如何划分不同模块的职责。**

# **一、为什么需要检测引擎？**

回顾上一阶段的代码：

```
system.addRecord({1, "A", Status::OK, 120});

system.addRecord({2, "A", Status::NG, 180});
```

这里存在一个问题：检测结果是我们在 `main()` 中直接指定的，并没有真正执行检测过程。

在实际视觉质检系统中，应该先获取待检测数据，再经过检测算法计算，最终得到 OK、NG 或其他状态。
所以，我们将原来的业务拆分为两个类。

|模块|主要职责|
|---|---|
|`InspectionEngine`|执行检测并产生检测状态|
|`InspectionSystem`|保存检测结果、查询统计、通知外部|
|`main()`|组织和调用各个模块|

这就是模块化设计的基本思想。

# **二、第一步：定义待检测任务**

## **2.1 区分检测输入和检测输出**

之前的 `InspectionRecord` 表示的是已经完成检测的结果。

但是在执行检测之前，我们还不知道产品是否合格。

因此，需要另外定义一个结构体，表示待检测任务。

在原有代码中增加：

```
struct InspectionTask
{
    int id;
    std::string product;
    int score;
    int duration;
    bool cameraReady;
};
```

每个成员的作用：

|成员|含义|
|---|---|
|`id`|检测任务编号|
|`product`|产品型号|
|`score`|模拟算法检测分数|
|`duration`|模拟检测耗时|
|`cameraReady`|相机是否准备就绪|

注意，当前我们还没有学习 OpenCV 和相机驱动，所以使用模拟分数代替真实图像算法。![[Pasted image 20261225155900.png]]
**2.2 两种结构体的区别**
![[Pasted image 20261225160010.png]]
`InspectionTask` 是检测所需要的输入数据。

`InspectionRecord` 是执行检测之后产生的结果数据。

检测引擎的职责，就是根据输入数据计算检测状态。
# **三、第二步：编写 InspectionEngine 类**

## **3.1 确定检测规则**

我们暂时约定以下模拟检测规则。

|条件|处理方式|
|---|---|
|分数不在 0～100 之间|抛出 `invalid_argument`|
|检测耗时为负数|抛出 `invalid_argument`|
|相机未准备就绪|抛出 `runtime_error`|
|检测耗时超过 400ms|返回 `TIMEOUT`|
|检测分数大于等于 80|返回 `OK`|
|检测分数低于 80|返回 `NG`|

首先增加头文件：

```
#include <stdexcept>
```

然后编写检测引擎类：

```
class InspectionEngine
{
public:
    Status inspect(const InspectionTask& task) const
    {
        // 检查分数是否合法
        if (task.score < 0 || task.score > 100)
        {
            throw std::invalid_argument("Invalid score");
        }

        // 检查耗时是否合法
        if (task.duration < 0)
        {
            throw std::invalid_argument("Invalid duration");
        }

        // 检查相机状态
        if (!task.cameraReady)
        {
            throw std::runtime_error("Camera not ready");
        }

        // 判断是否超时
        if (task.duration > 400)
        {
            return Status::TIMEOUT;
        }

        // 判断产品是否合格
        if (task.score >= 80)
        {
            return Status::OK;
        }

        return Status::NG;
    }
};
```

## **3.2 重点分析函数声明**

```
Status inspect(const InspectionTask& task) const
```

这一行其实包含了之前学习的多个知识点。

|组成部分|作用|
|---|---|
|`Status`|返回检测状态枚举|
|`inspect`|成员函数名称|
|`const InspectionTask&`|避免复制任务，并限制修改任务数据|
|最后的 `const`|限制成员函数修改当前对象的普通成员变量|

因为目前检测引擎只负责读取任务并进行判断，所以使用常量成员函数是合理的。
**3.3 检测引擎的执行流程**
![[Pasted image 20261225160109.png]]
注意：`NG` 和 `TIMEOUT` 在当前设计中通过返回值报告，而非法参数和相机异常通过 `throw` 报告。

这是本次教学程序选择的错误处理策略，并不是所有项目都必须采用这种方式。
# **四、第三步：单独理解检测引擎的使用**

先不考虑 `InspectionSystem` 类。

如果我们创建一个检测引擎：

```
InspectionEngine engine;
```

再创建一个检测任务：

```
InspectionTask task = {1, "A", 90, 120, true};
```

执行检测：

```
Status status = engine.inspect(task);
```

最后输出：

```
std::cout << statusToString(status) << '\n';
```

预期输出：

```
OK
```
# **五、第四步：连接两个模块**

## **5.1 最简单的连接方式**

假设已经创建了两个对象：

```
InspectionEngine engine;

InspectionSystem system;
```

再创建检测任务：

```
InspectionTask task = {1, "A", 90, 120, true};
```

首先由检测引擎产生状态：

```
Status status = engine.inspect(task);
```

然后根据任务数据和检测状态创建一条记录：

```
InspectionRecord record =
{
    task.id,
    task.product,
    status,
    task.duration
};
```

最后保存检测记录：

```
system.addRecord(record);
```

这样就完成了一次模拟检测的完整过程。

但如果 `engine.inspect(task)` 抛出异常，后面的保存操作就不会正常执行。

因此还需要进行异常处理。
## **5.2 封装 runInspection() 函数**

我们先不把这部分逻辑加入任何一个类，而是编写一个普通函数，负责协调两个模块。

在 `InspectionSystem` 和 `InspectionEngine` 的类定义之后增加：

```
void runInspection(
    const InspectionTask& task,
    const InspectionEngine& engine,
    InspectionSystem& system)
{
    Status status = Status::ERROR;

    try
    {
        // 执行检测
        status = engine.inspect(task);
    }
    catch (const std::invalid_argument& e)
    {
        std::cout << "Parameter error: "
                  << e.what() << '\n';

        status = Status::ERROR;
    }
    catch (const std::runtime_error& e)
    {
        std::cout << "Runtime error: "
                  << e.what() << '\n';

        status = Status::ERROR;
    }

    // 创建检测结果
    InspectionRecord record =
    {
        task.id,
        task.product,
        status,
        task.duration
    };

    // 保存检测记录
    system.addRecord(record);
}
```

这就是本阶段最重要的新增函数。
## **5.3 为什么三个参数都使用引用？**

```
const InspectionTask& task
```

我们需要读取任务数据，但不需要修改它。

```
const InspectionEngine& engine
```

我们只需要调用检测引擎的常量成员函数，不需要复制或修改引擎对象。

```
InspectionSystem& system
```

必须使用非 const 引用，因为 `addRecord()` 会修改系统内部的 `records_` 容器。

这样就把 Day 7 第一阶段学习的 `const` 知识应用到项目中了。

## **5.4 为什么 addRecord() 放在 try-catch 外面？**

无论检测正常完成，还是发生了我们预期能够处理的检测异常，我们都希望保存对应记录。

如果写成：

```
try
{
    status = engine.inspect(task);

    system.addRecord(record);
}
catch (...)
{
    // 处理异常
}
```

当 `inspect()` 抛出异常时，保存记录的语句就会被跳过。

而我们目前的设计是先处理检测状态，再统一保存记录。
![[Pasted image 20261225160445.png]]
另外，将 `addRecord()` 放在检测异常的捕获范围之外，也能避免把记录保存或回调自身发生的异常误判为检测执行失败。
# **六、第五步：修改上一阶段的 main()**

之前已经完成的代码都继续保留，包括：

- `InspectionStatus` 枚举。
    
- `InspectionRecord` 结构体。
    
- `InspectionSystem` 类。
    
- 统计查询功能。
    
- 连续 NG 告警回调。
    
- 良品率计算。
    

现在只需要在 `main()` 中创建检测引擎对象：

```
InspectionEngine engine;
```

将原来的九次 `system.addRecord()` 调用替换为：

```
runInspection({1, "A", 90, 120, true}, engine, system);

runInspection({2, "A", 60, 180, true}, engine, system);

runInspection({3, "A", 70, 250, true}, engine, system);

runInspection({4, "A", 85, 50, false}, engine, system);

runInspection({5, "A", 65, 220, true}, engine, system);

runInspection({6, "A", 50, 260, true}, engine, system);

runInspection({7, "A", 75, 310, true}, engine, system);

runInspection({8, "A", 90, 500, true}, engine, system);

runInspection({9, "A", 95, 150, true}, engine, system);
```
其他统计和输出代码不需要修改。
## **6.1 预期运行结果**

|ID|分数|耗时|相机就绪|检测结果|
|---|---|---|---|---|
|1|90|120ms|是|OK|
|2|60|180ms|是|NG|
|3|70|250ms|是|NG|
|4|85|50ms|否|ERROR|
|5|65|220ms|是|NG|
|6|50|260ms|是|NG|
|7|75|310ms|是|NG|
|8|90|500ms|是|TIMEOUT|
|9|95|150ms|是|OK|

预期终端输出：

```
1 A OK 120ms
2 A NG 180ms
3 A NG 250ms
Runtime error: Camera not ready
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

你会发现，这次得到的统计结果与上一阶段完全相同。

但是程序的设计发生了明显变化：以前是手动指定检测结果，现在是由检测引擎计算产生的。
# **八、联系实际项目的模块化设计**

现在我们已经有三个相互配合的部分。

|模块|知道哪些信息|不需要关心哪些信息|
|---|---|---|
|检测引擎|检测参数、检测规则|历史记录如何保存|
|记录管理类|检测记录、统计规则|检测算法如何实现|
|回调函数|当前检测结果、告警状态|检测结果如何产生|

假设未来我们将简单的分数判断替换成 OpenCV 图像检测算法，只要对外接口保持兼容，记录管理模块就不需要跟着修改。

这也是我们拆分 `InspectionEngine` 和 `InspectionSystem` 的主要目的。

**一个类负责相对明确的业务职责，避免将所有功能都集中在一个类中。**

## **综合实践第三步：使用移动语义优化数据传递**
# **一、分析当前程序的数据传递过程**

## **1.1 回顾上一阶段的代码**

在 `runInspection()` 函数末尾，我们编写了：

```
InspectionRecord record =
{
    task.id,
    task.product,
    status,
    task.duration
};

system.addRecord(record);
```

然后进入 `InspectionSystem` 的成员函数：

```
void addRecord(const InspectionRecord& record)
{
    records_.push_back(record);

    if (callback_)
    {
        callback_(record);
    }
}
```
我们先分析整个过程中，数据究竟是如何传递的。
![[Pasted image 20261225160923.png]]
注意，调用 `addRecord()` 时使用了常量引用，所以在参数传递过程中并没有复制整个结构体。

真正发生记录拷贝的是：

```
records_.push_back(record);
```
## **1.2 为什么会发生拷贝？**

先看看 `InspectionRecord` 的成员：

```
struct InspectionRecord
{
    int id;
    std::string product;
    Status status;
    int duration;
};
```

它的默认拷贝操作会逐个拷贝成员。

|成员|拷贝行为|
|---|---|
|`id`|复制整数|
|`product`|拷贝字符串对象|
|`status`|复制枚举值|
|`duration`|复制整数|

对于整数和枚举，复制成本很低。

但对于 `std::string`，如果数据量较大，复制可能涉及内存分配和字符复制。

未来实际项目中的检测记录还可能包含更多数据，例如：

- 图像文件路径。
    
- 各检测项的得分。
    
- 缺陷描述。
    
- 检测区域信息。
    
- 图像缓冲区。
    

此时就需要考虑如何避免不必要的数据复制。
在 `runInspection()` 函数末尾，我们编写了：

```
InspectionRecord record =
{
    task.id,
    task.product,
    status,
    task.duration
};

system.addRecord(record);
```

然后进入 `InspectionSystem` 的成员函数：

```
void addRecord(const InspectionRecord& record)
{
    records_.push_back(record);

    if (callback_)
    {
        callback_(record);
    }
}
```

我们先分析整个过程中，数据究竟是如何传递的。

**runInspection()**

创建局部变量 `record`

常量引用传递，不复制对象

**addRecord(const InspectionRecord& record)**

push_back(record)：拷贝构造

**records****_** **容器**

保存一份独立的检测记录

runInspection() 执行结束

原来的局部 record 被销毁

注意，调用 `addRecord()` 时使用了常量引用，所以在参数传递过程中并没有复制整个结构体。

真正发生记录拷贝的是：

```
records_.push_back(record);
```

## **1.2 为什么会发生拷贝？**

先看看 `InspectionRecord` 的成员：

```
struct InspectionRecord
{
    int id;
    std::string product;
    Status status;
    int duration;
};
```

它的默认拷贝操作会逐个拷贝成员。

|成员|拷贝行为|
|---|---|
|`id`|复制整数|
|`product`|拷贝字符串对象|
|`status`|复制枚举值|
|`duration`|复制整数|

对于整数和枚举，复制成本很低。

但对于 `std::string`，如果数据量较大，复制可能涉及内存分配和字符复制。

未来实际项目中的检测记录还可能包含更多数据，例如：

- 图像文件路径。
    
- 各检测项的得分。
    
- 缺陷描述。
    
- 检测区域信息。
    
- 图像缓冲区。
    

此时就需要考虑如何避免不必要的数据复制。

# **二、复习 vector 的 push_back()**

## **2.1 push_back 实际上有两个重载**

对于 C++11 及之后的 `std::vector`，其 `push_back()` 接口可以简化理解为：

```
void push_back(const T& value);
```

```
void push_back(T&& value);
```

第一种接收常量左值引用，通常用于拷贝元素。

第二种接收右值引用，通常用于移动元素。

假设有：

```
std::vector<std::string> names;

std::string name = "Camera";
```

执行：

```
names.push_back(name);
```

选择拷贝版本。

执行：

```
names.push_back(std::move(name));
```

选择移动版本。
![[Pasted image 20261225161026.png]]
注意：对于短字符串，移动不一定比拷贝明显更快。对于包含大量动态数据的对象，移动语义的优势通常更加明显。
## **2.2 一个容易犯的错误**

假设我们直接修改原来的 `addRecord()`：

```
void addRecord(const InspectionRecord& record)
{
    records_.push_back(std::move(record));
}
```

这样能够实现移动优化吗？

**通常不能。对于我们当前的结构体，仍然会发生拷贝。**

因为 `record` 是常量引用。

```
std::move(record)
```

保留了 `const` 属性，产生 `const InspectionRecord&&` 类型的表达式。

而正常的移动构造函数需要：

```
InspectionRecord(InspectionRecord&& other);
```

它不能绑定这个 const 右值。

所以最终仍会匹配拷贝操作。

这正是 Day 7 第四阶段学习过的知识：`std::move` 不会去除 const，也不保证一定发生移动。
# **三、第一种优化方案：使用函数重载**

为了同时支持拷贝和移动，我们可以提供两个 `addRecord()` 函数。

## **3.1 保留原来的拷贝版本**

```
void addRecord(const InspectionRecord& record)
{
    records_.push_back(record);

    if (callback_)
    {
        callback_(records_.back());
    }
}
```

这里暂时将回调参数修改为：

```
records_.back()
```

它返回容器中最后一个元素的引用，也就是刚才保存的检测记录。

为什么这样修改？稍后会解释。

## **3.2 增加移动版本**

```
void addRecord(InspectionRecord&& record)
{
    records_.push_back(std::move(record));

    if (callback_)
    {
        callback_(records_.back());
    }
}
```

观察两个函数的区别。

|拷贝版本|移动版本|
|---|---|
|`const InspectionRecord& record`|`InspectionRecord&& record`|
|`push_back(record)`|`push_back(std::move(record))`|
|保留源对象原有内容|允许转移源对象资源|

这两个函数名称相同，但是参数类型不同，因此属于函数重载。
这是本阶段的重点。

```
void addRecord(InspectionRecord&& record)
{
    records_.push_back(std::move(record));
}
```

既然 `record` 已经声明为右值引用，为什么不直接写：

```
records_.push_back(record);
```

还记得我们之前学习过的结论吗？

**具名右值引用表达式是左值。**

虽然参数类型是：

```
InspectionRecord&&
```

但是在函数内部直接使用名称：

```
record
```

它仍然是左值表达式。

所以必须再次使用：

```
std::move(record)
```

才能让 `push_back()` 匹配移动版本。
## **3.4 两种重载的调用方式**

### **情况一：传入左值**

```
InspectionRecord record =
{
    1, "A", Status::OK, 120
};

system.addRecord(record);
```

调用：

```
void addRecord(const InspectionRecord& record);
```

### **情况二：传入将亡值**

```
system.addRecord(std::move(record));
```

调用：

```
void addRecord(InspectionRecord&& record);
```

### **情况三：传入临时对象**

```
system.addRecord({2, "B", Status::NG, 180});
```

这里通过初始化列表构造临时的 `InspectionRecord` 对象，匹配右值引用重载。
# **四、为什么需要修改回调函数的参数？**

原来的代码：

```
if (callback_)
{
    callback_(record);
}
```

对于拷贝版本，这没有问题。

但是对于移动版本：

```
void addRecord(InspectionRecord&& record)
{
    records_.push_back(std::move(record));

    if (callback_)
    {
        callback_(record);
    }
}
```

这里就出现了一个问题。

当执行完：

```
records_.push_back(std::move(record));
```

之后，`record` 已经是被移动过的对象。

例如，它里面的 `product` 字符串可能不再保留原来的值。

如果此时再输出：

```
callback_(record);
```

回调就可能读取到不符合预期的检测记录。
![[Pasted image 20261225161353.png]]
正确写法：

```
if (callback_)
{
    callback_(records_.back());
}
```

这对拷贝版本和移动版本都适用。

不过目前需要约定：回调只在当前调用期间读取记录，不保存这个引用，也不在回调内部再次添加、删除记录。否则容器扩容等操作可能造成引用失效。

当前的打印和连续 NG 告警回调满足这个要求。
# **五、第二种优化方案：按值传参（推荐本阶段使用）**

上面的函数重载方案完全可以使用。

但是你有没有发现，两个函数的代码非常相似？

还有一种更加简洁的写法。

直接将原来的 `addRecord()` 替换为：

```
void addRecord(InspectionRecord record)
{
    records_.push_back(std::move(record));

    if (callback_)
    {
        callback_(records_.back());
    }
}
```

注意，这一次参数既没有 `const`，也没有 `&`。

```
InspectionRecord record
```

它采用的是按值传递。

## **5.1 为什么按值传递也能进行移动优化？**

假设调用：

```
system.addRecord({1, "A", Status::OK, 120});
```

在 C++17 中，这里可以直接构造函数的参数对象。

然后：

```
records_.push_back(std::move(record));
```

将参数对象移动到容器中。
![[Pasted image 20261225161452.png]]
## **5.2 三种接口方案对比**

下面只统计新插入元素相关的 `InspectionRecord` 拷贝和移动，不包含构造任务数据、字符串初始化以及 vector 扩容等额外操作。

|调用方式|原 const 引用方案|两个重载方案|按值传参方案|
|---|---|---|---|
|`addRecord(record)`|1 次拷贝|1 次拷贝|1 次拷贝 + 1 次移动|
|`addRecord(std::move(record))`|1 次拷贝|1 次移动|2 次移动|
|直接传入临时记录|1 次拷贝|1 次移动|1 次移动|

因此，按值传参并不意味着所有场景都更加高效。

它的优势是：

- 接口简单。
    
- 不需要重复编写重载函数。
    
- 同时支持左值和右值调用。
    
- 对直接构造临时记录的场景比较合适。
    

我们当前的质检系统主要是生成新记录之后，立即将其交给记录管理类保存。因此，本阶段选择**按值传参，再移动到容器中**的方案。

不要同时保留上述两种接口方案，选择其中一种即可。
上一阶段的函数末尾：

```
InspectionRecord record =
{
    task.id,
    task.product,
    status,
    task.duration
};

system.addRecord(record);
```

由于这个局部变量在保存完成后不再使用，可以直接简化为：

```
system.addRecord(
    {
        task.id,
        task.product,
        status,
        task.duration
    }
);
```

修改后的完整 `runInspection()` 如下：

```
void runInspection(
    const InspectionTask& task,
    const InspectionEngine& engine,
    InspectionSystem& system)
{
    Status status = Status::ERROR;

    try
    {
        status = engine.inspect(task);
    }
    catch (const std::invalid_argument& e)
    {
        std::cout << "Parameter error: "
                  << e.what() << '\n';

        status = Status::ERROR;
    }
    catch (const std::runtime_error& e)
    {
        std::cout << "Runtime error: "
                  << e.what() << '\n';

        status = Status::ERROR;
    }

    // 直接构造参数对象
    system.addRecord(
        {
            task.id,
            task.product,
            status,
            task.duration
        }
    );
}
```

注意，`task.product` 仍然需要复制到新的检测记录中，因为 `task` 是常量引用，我们不希望破坏原始检测任务的数据。

本次优化的是**新建检测记录到记录容器之间的数据传递过程**。
# **七、回顾 Rule of Zero**

你可能还有一个疑问：

我们并没有为 `InspectionRecord` 编写移动构造函数，为什么能够进行移动构造？

```
struct InspectionRecord
{
    int id;
    std::string product;
    Status status;
    int duration;
};
```

因为这个结构体没有自定义特殊成员函数，其成员也支持相应的拷贝和移动操作。

编译器可以隐式生成移动构造函数。

它的行为可以简化理解为：

```
InspectionRecord(InspectionRecord&& other)
    : id(other.id),
      product(std::move(other.product)),
      status(other.status),
      duration(other.duration)
{
}
```

上面只是用于理解隐式移动行为的示意代码，**不需要真的将它添加到结构体中。**
![[Pasted image 20261225162302.png]]
这就是零法则的优势。

我们不需要手动实现资源管理逻辑，就可以利用标准库提供的拷贝和移动能力。
# **八、编译与验证**

完成上述两个修改后，重新编译：

```
g++ -std=c++17 -Wall -Wextra -g day07_inspection.cpp -o day07_inspection

./day07_inspection
```

如果继续使用上一阶段的九条测试任务，预期统计结果应保持不变。
代码优化有一个重要原则：在没有修改业务需求的情况下，优化之后的程序应该保持原有功能和结果。
# **九、补充：push_back 与 emplace_back（了解）**

在现代 C++ 代码中，你还可能经常看到：

```
records_.emplace_back(...);
```

它可以将构造参数直接传递给容器中元素的构造过程，避免某些临时对象的创建。

例如：

```
std::vector<std::string> names;

names.push_back(std::string("Camera"));

names.emplace_back("Camera");
```

第二种可以直接根据 `"Camera"` 构造容器中的字符串对象。

|接口|主要特点|
|---|---|
|`push_back()`|将已有对象或临时对象拷贝、移动到容器|
|`emplace_back()`|根据传入参数直接构造元素|

但是，我们目前使用 C++17，`InspectionRecord` 是没有自定义构造函数的聚合结构体，不能直接用四个成员参数调用 `emplace_back()` 构造它。

因此目前继续使用 `push_back()` 即可，不需要为了使用新接口而额外修改结构体设计。

## **综合实践第四步：使用模板封装通用查询**
# **一、为什么还需要使用模板？**

## **1.1 观察现有代码**

目前我们的 `InspectionSystem` 中已经存在多个统计函数。

统计指定检测状态：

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

统计耗时超过阈值的记录：

```
std::size_t countSlow(int threshold) const
{
    return std::count_if(
        records_.begin(),
        records_.end(),
        [threshold](const InspectionRecord& r)
        {
            return r.duration > threshold;
        }
    );
}
```

统计指定产品型号：

```
std::size_t countByProduct(
    const std::string& product) const
{
    return std::count_if(
        records_.begin(),
        records_.end(),
        [product](const InspectionRecord& r)
        {
            return r.product == product;
        }
    );
}
```

仔细观察，你会发现三个函数中都有完全相同的代码：

```
return std::count_if(
    records_.begin(),
    records_.end(),
    // Lambda 判断条件
);
```
真正发生变化的只有 Lambda。
![[Pasted image 20261225164610.png]]
既然判断条件是唯一变化的部分，我们就可以把它作为参数传入函数。

这就是接下来使用模板的原因。
# **二、第一步：实现通用统计函数 countIf()**

## **2.1 先从普通函数思考**

假设我们希望实现：

```
system.countIf(某个判断条件);
```

这个判断条件可以是：

```
[](const InspectionRecord& r)
{
    return r.status == Status::NG;
}
```

也可以是：

```
[](const InspectionRecord& r)
{
    return r.duration > 200;
}
```

问题来了：每个 Lambda 都有自己独特的闭包类型，应该使用什么类型接收它们？

之前学习过的 `std::function` 可以解决这个问题，但今天我们使用函数模板。

## **2.2 编写成员函数模板**

在 `InspectionSystem` 类的 `public` 部分增加：

```
template <typename Predicate>
std::size_t countIf(Predicate pred) const
{
    return std::count_if(
        records_.begin(),
        records_.end(),
        pred
    );
}
```

这就是完整的通用统计函数。

逐行理解：

```
template <typename Predicate>
```

声明一个类型模板参数。

这里的 `Predicate` 与之前使用的 `T` 本质相同，只是名称更加明确。

Predicate 的中文意思是**谓词**，在这里指用于返回判断结果的可调用对象。

```
std::size_t countIf(Predicate pred) const
```

- `Predicate`：判断条件的类型。
    
- `pred`：实际传入的判断对象，例如 Lambda。
    
- `std::size_t`：返回满足条件的记录数量。
    
- `const`：该函数不需要修改检测记录。
    

```
return std::count_if(
    records_.begin(),
    records_.end(),
    pred
);
```

将外部传入的判断对象继续交给 STL 算法使用。

## **2.3 如何调用？**

例如统计 NG 数量：

```
auto ngCount = system.countIf(
    [](const InspectionRecord& r)
    {
        return r.status == Status::NG;
    }
);
```

编译器会根据这个 Lambda 推导 `Predicate` 的类型。

在程序运行时，`std::count_if` 遍历容器并不断调用传入的 Lambda。
![[Pasted image 20261225164711.png]]
如果暂时不考虑 STL 算法的具体实现，可以将 `countIf()` 的核心功能理解成：

```
template <typename Predicate>
std::size_t countIf(Predicate pred) const
{
    std::size_t count = 0;

    for (const auto& r : records_)
    {
        if (pred(r))
        {
            ++count;
        }
    }

    return count;
}
```

这个版本与你之前使用普通 for 循环统计 NG 数量的逻辑非常相似。

区别只是判断条件不再固定，而是由调用者传入。
# **三、第二步：重构原来的统计函数**

现在已经有了通用的 `countIf()`，就可以简化其他成员函数。

## **3.1 修改 countByStatus()**

```
std::size_t countByStatus(Status target) const
{
    return countIf(
        [target](const InspectionRecord& r)
        {
            return r.status == target;
        }
    );
}
```

## **3.2 修改 countSlow()**

```
std::size_t countSlow(int threshold) const
{
    return countIf(
        [threshold](const InspectionRecord& r)
        {
            return r.duration > threshold;
        }
    );
}
```

## **3.3 修改 countByProduct()**

```
std::size_t countByProduct(
    const std::string& product) const
{
    return countIf(
        [product](const InspectionRecord& r)
        {
            return r.product == product;
        }
    );
}
```

## **3.4 保留专用业务接口**

之前编写的 `countOK()` 和 `countNG()` 仍然保留。

```
std::size_t countOK() const
{
    return countByStatus(Status::OK);
}

std::size_t countNG() const
{
    return countByStatus(Status::NG);
}
```

现在我们的统计功能形成了三个层次。
![[Pasted image 20261225164922.png]]
例如：

```
system.countNG();
```

实际调用顺序为：

```
countNG()
    ↓
countByStatus(Status::NG)
    ↓
countIf(Lambda)
    ↓
std::count_if()
    ↓
返回统计结果
```

这是一种常见的代码复用方式：对外提供容易理解的业务接口，对内复用通用实现。

# **四、第三步：实现通用筛选函数 filterIf()**

理解了 `countIf()` 之后，`filterIf()` 就比较简单了。

## **4.1 区分统计与筛选**

|函数|功能|返回值|使用的 STL 算法|
|---|---|---|---|
|`countIf()`|统计符合条件的数量|整数|`count_if`|
|`filterIf()`|获取全部符合条件的记录|vector|`copy_if`|

它们都需要外部提供判断条件。

## **4.2 编写 filterIf()**

需要包含头文件：

```
#include <iterator>
```

在 `InspectionSystem` 的 `public` 部分增加：

```
template <typename Predicate>
std::vector<InspectionRecord>
filterIf(Predicate pred) const
{
    std::vector<InspectionRecord> result;

    std::copy_if(
        records_.begin(),
        records_.end(),
        std::back_inserter(result),
        pred
    );

    return result;
}
```

这里并没有新的语法，只是将 Day 6 学过的 `copy_if` 与函数模板结合起来。

同样的判断条件，可以交给不同的通用函数执行不同的数据处理操作。

# **五、第四步：重构原来的筛选函数**

## **5.1 根据状态筛选**

```
std::vector<InspectionRecord>
getRecordsByStatus(Status target) const
{
    return filterIf(
        [target](const InspectionRecord& r)
        {
            return r.status == target;
        }
    );
}
```

## **5.2 根据产品型号筛选**

```
std::vector<InspectionRecord>
getRecordsByProduct(const std::string& product) const
{
    return filterIf(
        [product](const InspectionRecord& r)
        {
            return r.product == product;
        }
    );
}
```

## **5.3 获取全部 NG 记录**

```
std::vector<InspectionRecord>
getNGRecords() const
{
    return getRecordsByStatus(Status::NG);
}
```

经过改造之后，我们不需要在每个筛选函数中重复定义容器、调用 `copy_if` 和编写返回语句。

这些工作都交给 `filterIf()` 完成。

# **六、模板与 std::function 有什么区别？**

这一部分是 Day 6 与 Day 7 的知识结合，也是常见面试题。

你可能会想到，之前的通用统计函数也可以这样写：

```
std::size_t countIf(
    std::function<bool(const InspectionRecord&)> pred) const
{
    return std::count_if(
        records_.begin(),
        records_.end(),
        pred
    );
}
```

这同样可以实现功能。

对比现在的模板版本：

```
template <typename Predicate>
std::size_t countIf(Predicate pred) const
{
    return std::count_if(
        records_.begin(),
        records_.end(),
        pred
    );
}
```

|对比项|函数模板|std::function|
|---|---|---|
|可调用对象类型|编译时确定|通过统一包装器管理|
|支持 Lambda|支持|支持符合要求的可复制 Lambda|
|调用性能|更容易被编译器内联|可能存在间接调用开销|
|存储不同类型的回调|不适合直接作为统一成员类型|适合|
|典型使用场景|STL 算法、通用查询|回调注册、事件通知|

## **6.1 为什么查询函数使用模板？**

```
template <typename Predicate>
std::size_t countIf(Predicate pred) const;
```

因为查询条件只在本次函数调用期间使用，不需要长期保存。

编译器可以根据不同 Lambda 的类型生成相应的函数实例。

## **6.2 为什么检测回调仍然使用 std::function？**

```
using Callback =
    std::function<void(const InspectionRecord&)>;

Callback callback_;
```

因为我们的系统需要长期保存一个外部注册的回调，并且允许之后替换成其他类型的 Lambda。

通过 `std::function`，这些不同类型的可调用对象就可以存放在同一个成员变量中。

**不同技术解决不同问题，不需要为了使用模板而把原来的 std::function 全部替换掉。**

# **七、本次需要添加到类中的核心代码**

为了方便你对照，下面集中给出本阶段需要添加或替换的成员函数。

原来的 `addRecord()`、`setCallback()`、`printAll()`、检测引擎和异常处理代码保持不变。

将下面的代码放在 `InspectionSystem` 的 `public` 部分，已经存在的同名函数进行替换，不要重复定义。

```
// ==================== 通用统计 ====================

template <typename Predicate>
std::size_t countIf(Predicate pred) const
{
    return std::count_if(
        records_.begin(),
        records_.end(),
        pred
    );
}

// ==================== 通用筛选 ====================

template <typename Predicate>
std::vector<InspectionRecord>
filterIf(Predicate pred) const
{
    std::vector<InspectionRecord> result;

    std::copy_if(
        records_.begin(),
        records_.end(),
        std::back_inserter(result),
        pred
    );

    return result;
}

// ==================== 业务统计 ====================

std::size_t countByStatus(Status target) const
{
    return countIf(
        [target](const InspectionRecord& r)
        {
            return r.status == target;
        }
    );
}

std::size_t countOK() const
{
    return countByStatus(Status::OK);
}

std::size_t countNG() const
{
    return countByStatus(Status::NG);
}

std::size_t countSlow(int threshold) const
{
    return countIf(
        [threshold](const InspectionRecord& r)
        {
            return r.duration > threshold;
        }
    );
}

std::size_t countByProduct(
    const std::string& product) const
{
    return countIf(
        [product](const InspectionRecord& r)
        {
            return r.product == product;
        }
    );
}

std::size_t getAbnormalCount() const
{
    return countIf(
        [](const InspectionRecord& r)
        {
            return r.status == Status::ERROR ||
                   r.status == Status::TIMEOUT;
        }
    );
}

// ==================== 业务筛选 ====================

std::vector<InspectionRecord>
getRecordsByStatus(Status target) const
{
    return filterIf(
        [target](const InspectionRecord& r)
        {
            return r.status == target;
        }
    );
}

std::vector<InspectionRecord>
getRecordsByProduct(const std::string& product) const
{
    return filterIf(
        [product](const InspectionRecord& r)
        {
            return r.product == product;
        }
    );
}

std::vector<InspectionRecord>
getNGRecords() const
{
    return getRecordsByStatus(Status::NG);
}

// ==================== 良品率 ====================

double getPassRate() const
{
    auto okCount = countOK();

    auto validCount = okCount + countNG();

    if (validCount == 0)
    {
        return 0.0;
    }

    return 100.0 * okCount / validCount;
}
```

模板函数目前直接定义在类内部即可。如果后续拆分为多文件工程，这部分模板定义通常需要放在头文件中，方便编译器进行实例化。
# **八、验证通用查询功能**

保留之前的九条检测任务。

在 `main()` 中所有检测任务执行完成之后，增加以下测试代码。

## **8.1 统计耗时超过 200ms 的 NG 产品**

```
int threshold = 200;

auto slowNGCount = system.countIf(
    [threshold](const InspectionRecord& r)
    {
        return r.status == Status::NG &&
               r.duration > threshold;
    }
);

std::cout << "Slow NG count: "
          << slowNGCount << '\n';
```

预期输出：

```
Slow NG count: 4
```

这四条记录的编号分别为 3、5、6、7。

注意，第 8 条记录虽然耗时为 500ms，但它的状态是 TIMEOUT，不符合 NG 条件。

## **8.2 筛选所有异常检测记录**

```
auto abnormalRecords = system.filterIf(
    [](const InspectionRecord& r)
    {
        return r.status == Status::ERROR ||
               r.status == Status::TIMEOUT;
    }
);

std::cout << "=== Abnormal records ===\n";

for (const auto& r : abnormalRecords)
{
    printRecord(r);
}
```

预期输出：

```
=== Abnormal records ===
4 A ERROR 50ms
8 A TIMEOUT 500ms
```

## **8.3 编译运行**

```
g++ -std=c++17 -Wall -Wextra -g day07_inspection.cpp -o day07_inspection

./day07_inspection
```

最终预期统计结果：

| 查询项目                 | 结果     |
| -------------------- | ------ |
| 检测总数                 | 9      |
| OK 数量                | 2      |
| NG 数量                | 5      |
| ERROR 数量             | 1      |
| TIMEOUT 数量           | 1      |
| 异常检测数量               | 2      |
| 耗时超过 200ms 的数量       | 5      |
| 耗时超过 200ms 且为 NG 的数量 | 4      |
| 有效判定良品率              | 28.57% |
| 连续 NG 告警次数           | 1      |
# **九、理解模板在当前项目中的价值**

假设未来又出现一个新的查询需求：

**查找型号 A、检测不合格、耗时超过 250ms 的全部记录。**

在以前的设计中，我们可能会为这个需求额外编写一个成员函数。

但现在可以直接调用：

```
auto result = system.filterIf(
    [](const InspectionRecord& r)
    {
        return r.product == "A" &&
               r.status == Status::NG &&
               r.duration > 250;
    }
);
```

完全不需要修改 `InspectionSystem` 类的内部实现。

这就是模板和 Lambda 结合的价值：

- 模板负责支持不同类型的判断对象。
    
- Lambda 负责描述具体的业务条件。
    
- STL 算法负责执行通用的数据处理过程。
    
- 类负责封装和管理内部数据。
    

这四项技术不是孤立的，它们可以相互配合。

**思考题**
## **1. Predicate 的实际类型由什么决定？**

由调用 `filterIf()` 时传入的可调用对象决定。

例如：

```
system.filterIf(
    [threshold](const InspectionRecord& r)
    {
        return r.duration > threshold;
    }
);
```

编译器根据这个 Lambda 闭包对象的类型，自动推导模板参数 `Predicate`。

`Predicate` 不是固定的 `bool` 类型，而是一个类型模板参数。

## **2. Lambda 中为什么需要捕获 threshold？**

因为 `threshold` 是 Lambda 外部定义的局部变量，而 Lambda 内部需要使用它。

```
[threshold]
```

表示按值捕获，将当前阈值复制到闭包对象中。

即使外部阈值后来改变，也不影响已经创建的 Lambda 所保存的阈值。

## **3. filterIf() 是否会改变原来 records_ 容器中的数据？**

不会。

因为我们的实现是：

```
std::vector<InspectionRecord> result;

std::copy_if(
    records_.begin(),
    records_.end(),
    std::back_inserter(result),
    pred
);

return result;
```

`copy_if()` 将符合条件的记录复制到新的容器 `result` 中，不会改变原始容器的内容和顺序。

## **4. 模板的实例化发生在什么时候？**

发生在**编译期间**。

但是 `filterIf()` 遍历容器、调用 Lambda、执行条件判断和复制记录，这些操作发生在程序运行期间。

需要区分模板实例化和函数执行这两个过程。

## **5. 增加新的筛选条件，是否必须修改 InspectionSystem 类？**

不需要。

只要新的查询仍然属于现有的条件筛选需求，就可以直接传入新的 Lambda。

例如查找耗时超过 300ms 的 NG 记录：

```
auto result = system.filterIf(
    [](const InspectionRecord& r)
    {
        return r.status == Status::NG &&
               r.duration > 300;
    }
);
```

这是因为我们已经将通用的筛选逻辑封装到 `filterIf()` 中，具体业务判断由外部决定。

这体现了泛型编程、代码复用和模块解耦的思想。

# **综合实践第五步：功能整合与多文件工程**
### **二、项目总体架构**

经过 Day 6 和 Day 7 的学习，我们已经从一个简单的结构体，逐步实现了一个具有多个模块的模拟质检系统。
![[Pasted image 20261225172013.png]]
每个模块都有自己的职责。

|模块|职责|
|---|---|
|`InspectionTask`|保存待检测任务|
|`InspectionRecord`|保存检测结果|
|`InspectionEngine`|执行检测|
|`InspectionSystem`|管理检测记录|
|`runInspection()`|协调模块、处理检测异常|
|Lambda 回调|处理检测结果通知和告警|
|`main()`|组织整个程序|

这种设计比将所有功能堆积在 `main()` 中更加容易维护。
# **三、第一步：拆分工程文件**

之前我们的所有代码都写在：

```
day07_inspection.cpp
```

当程序越来越复杂时，需要通过头文件和源文件进行模块化管理。

创建以下工程目录：

```
day07/
├── inspection_types.h
├── inspection_types.cpp
├── inspection_engine.h
├── inspection_engine.cpp
├── inspection_system.h
├── inspection_system.cpp
└── main.cpp
```

## **3.1 文件职责**

| 文件                      | 内容             |
| ----------------------- | -------------- |
| `inspection_types.h`    | 枚举、结构体、公共函数声明  |
| `inspection_types.cpp`  | 状态转换与记录输出      |
| `inspection_engine.h`   | 检测引擎类声明        |
| `inspection_engine.cpp` | 检测引擎功能实现       |
| `inspection_system.h`   | 记录管理类声明及模板函数定义 |
| `inspection_system.cpp` | 普通成员函数实现       |
| `main.cpp`              | 主程序、回调和模块协调    |
## **3.2 文件之间的依赖关系**
![[Pasted image 20261225172145.png]]
两个业务类都需要使用公共的数据类型。

因此我们将枚举和结构体单独放到 `inspection_types.h` 中，避免重复定义，也不需要让两个业务类互相包含对方的头文件。

# **四、第二步：编写公共数据类型模块**

## **4.1 inspection_types.h**

```
#pragma once

#include <string>

// 检测状态
enum class InspectionStatus
{
    OK,
    NG,
    ERROR,
    TIMEOUT
};

using Status = InspectionStatus;

// 待检测任务
struct InspectionTask
{
    int id;
    std::string product;
    int score;
    int duration;
    bool cameraReady;
};

// 检测结果
struct InspectionRecord
{
    int id;
    std::string product;
    Status status;
    int duration;
};

// 函数声明
const char* statusToString(Status status);

void printRecord(const InspectionRecord& r);
```

### **为什么使用 #pragma once？**

```
#pragma once
```

用于防止同一个头文件在一次编译过程中被重复包含。

G++ 支持这种写法。

也可以使用你之前在 C 语言中学过的头文件保护：

```
#ifndef INSPECTION_TYPES_H
#define INSPECTION_TYPES_H

// 头文件内容

#endif
```

两种方式都可以满足当前工程的需要。

## **4.2 inspection_types.cpp**

```
#include "inspection_types.h"
#include <iostream>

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
```

这一模块没有任何复杂的新逻辑，只是将之前的代码放入独立文件中。

# **五、第三步：编写检测引擎模块**

## **5.1 inspection_engine.h**

```
#pragma once

#include "inspection_types.h"

class InspectionEngine
{
private:
    // 合格分数阈值
    int passThreshold_ = 80;

public:
    // 设置合格阈值
    void setPassThreshold(int threshold);

    // 获取合格阈值
    int getPassThreshold() const;

    // 执行检测
    Status inspect(const InspectionTask& task) const;
};
```

这里的头文件主要说明检测引擎能够提供什么功能，而不展开具体实现。

## **5.2 inspection_engine.cpp**

```
#include "inspection_engine.h"
#include <stdexcept>

// 设置合格分数阈值
void InspectionEngine::setPassThreshold(int threshold)
{
    if (threshold < 0 || threshold > 100)
    {
        throw std::invalid_argument(
            "Invalid pass threshold"
        );
    }

    passThreshold_ = threshold;
}

// 获取合格阈值
int InspectionEngine::getPassThreshold() const
{
    return passThreshold_;
}

// 执行模拟检测
Status InspectionEngine::inspect(
    const InspectionTask& task) const
{
    if (task.score < 0 || task.score > 100)
    {
        throw std::invalid_argument("Invalid score");
    }

    if (task.duration < 0)
    {
        throw std::invalid_argument("Invalid duration");
    }

    if (!task.cameraReady)
    {
        throw std::runtime_error("Camera not ready");
    }

    if (task.duration > 400)
    {
        return Status::TIMEOUT;
    }

    return task.score >= passThreshold_
        ? Status::OK
        : Status::NG;
}
```

### **本模块重点**

检测引擎不需要知道：

- 检测结果保存在哪里。
    
- 是否需要触发连续 NG 告警。
    
- 如何计算良品率。
    
- 是否需要对记录排序。
    

它只负责执行检测并产生检测状态。

这就是单一职责思想在当前项目中的应用。

# **六、第四步：编写质检记录管理模块**

这是整个工程代码最多的模块，但其中的功能我们已经在之前逐步实现过。

## **6.1 inspection_system.h**

```
#pragma once

#include "inspection_types.h"
#include <algorithm>
#include <cstddef>
#include <functional>
#include <iterator>
#include <vector>

class InspectionSystem
{
public:
    // 检测完成回调类型
    using Callback =
        std::function<void(const InspectionRecord&)>;

private:
    // 检测记录容器
    std::vector<InspectionRecord> records_;

    // 检测完成回调
    Callback callback_;

public:
    // ==================== 基础功能 ====================

    void setCallback(Callback cb);

    void addRecord(InspectionRecord record);

    void printAll() const;

    std::size_t getTotalCount() const;

    // ==================== 通用统计 ====================

    template <typename Predicate>
    std::size_t countIf(Predicate pred) const
    {
        return std::count_if(
            records_.begin(),
            records_.end(),
            pred
        );
    }

    // ==================== 通用筛选 ====================

    template <typename Predicate>
    std::vector<InspectionRecord>
    filterIf(Predicate pred) const
    {
        std::vector<InspectionRecord> result;

        std::copy_if(
            records_.begin(),
            records_.end(),
            std::back_inserter(result),
            pred
        );

        return result;
    }

    // ==================== 业务统计 ====================

    std::size_t countByStatus(Status target) const;

    std::size_t countOK() const;

    std::size_t countNG() const;

    std::size_t countSlow(int threshold) const;

    std::size_t countByProduct(
        const std::string& product) const;

    std::size_t getAbnormalCount() const;

    double getPassRate() const;

    // ==================== 业务查询 ====================

    void printFirstNG() const;

    std::vector<InspectionRecord>
    getNGRecords() const;

    std::vector<InspectionRecord>
    getRecordsByStatus(Status target) const;

    std::vector<InspectionRecord>
    getRecordsByProduct(
        const std::string& product) const;

    // ==================== 排序 ====================

    std::vector<InspectionRecord>
    getSortedRecords() const;
};
```

## **6.2 为什么模板函数仍然定义在头文件中？**

注意这里有两种不同的写法。

普通函数只在头文件中声明：

```
std::size_t countNG() const;
```

模板函数则直接定义：

```
template <typename Predicate>
std::size_t countIf(Predicate pred) const
{
    return std::count_if(
        records_.begin(),
        records_.end(),
        pred
    );
}
```

原因是模板参数需要根据实际调用进行推导和实例化，因此编译器通常需要在调用处看到完整的模板定义。
![[Pasted image 20261225172234.png]]
这是本次多文件工程拆分最需要注意的地方。

## **6.3 inspection_system.cpp**

```
#include "inspection_system.h"
#include <iostream>
#include <utility>

// ==================== 基础功能 ====================

// 注册回调
void InspectionSystem::setCallback(Callback cb)
{
    callback_ = std::move(cb);
}

// 添加检测记录
void InspectionSystem::addRecord(InspectionRecord record)
{
    records_.push_back(std::move(record));

    if (callback_)
    {
        callback_(records_.back());
    }
}

// 输出全部记录
void InspectionSystem::printAll() const
{
    for (const auto& r : records_)
    {
        printRecord(r);
    }
}

// 获取记录总数
std::size_t InspectionSystem::getTotalCount() const
{
    return records_.size();
}

// ==================== 业务统计 ====================

std::size_t InspectionSystem::countByStatus(
    Status target) const
{
    return countIf(
        [target](const InspectionRecord& r)
        {
            return r.status == target;
        }
    );
}

std::size_t InspectionSystem::countOK() const
{
    return countByStatus(Status::OK);
}

std::size_t InspectionSystem::countNG() const
{
    return countByStatus(Status::NG);
}

std::size_t InspectionSystem::countSlow(
    int threshold) const
{
    return countIf(
        [threshold](const InspectionRecord& r)
        {
            return r.duration > threshold;
        }
    );
}

std::size_t InspectionSystem::countByProduct(
    const std::string& product) const
{
    return countIf(
        [product](const InspectionRecord& r)
        {
            return r.product == product;
        }
    );
}

std::size_t InspectionSystem::getAbnormalCount() const
{
    return countIf(
        [](const InspectionRecord& r)
        {
            return r.status == Status::ERROR ||
                   r.status == Status::TIMEOUT;
        }
    );
}

double InspectionSystem::getPassRate() const
{
    auto okCount = countOK();

    auto validCount = okCount + countNG();

    if (validCount == 0)
    {
        return 0.0;
    }

    return 100.0 * okCount / validCount;
}

// ==================== 业务查询 ====================

// 查找并输出第一条 NG 记录
void InspectionSystem::printFirstNG() const
{
    auto it = std::find_if(
        records_.begin(),
        records_.end(),
        [](const InspectionRecord& r)
        {
            return r.status == Status::NG;
        }
    );

    if (it != records_.end())
    {
        printRecord(*it);
    }
    else
    {
        std::cout << "No NG records\n";
    }
}

// 根据状态筛选
std::vector<InspectionRecord>
InspectionSystem::getRecordsByStatus(
    Status target) const
{
    return filterIf(
        [target](const InspectionRecord& r)
        {
            return r.status == target;
        }
    );
}

// 获取全部 NG 记录
std::vector<InspectionRecord>
InspectionSystem::getNGRecords() const
{
    return getRecordsByStatus(Status::NG);
}

// 根据产品型号筛选
std::vector<InspectionRecord>
InspectionSystem::getRecordsByProduct(
    const std::string& product) const
{
    return filterIf(
        [product](const InspectionRecord& r)
        {
            return r.product == product;
        }
    );
}

// ==================== 排序功能 ====================

// 数字越小，显示优先级越高
static int statusPriority(Status status)
{
    switch (status)
    {
        case Status::NG:
            return 0;

        case Status::ERROR:
            return 1;

        case Status::TIMEOUT:
            return 2;

        case Status::OK:
            return 3;
    }

    return 4;
}

// 获取多条件排序后的记录
std::vector<InspectionRecord>
InspectionSystem::getSortedRecords() const
{
    // 保留原始记录顺序
    auto result = records_;

    std::sort(
        result.begin(),
        result.end(),
        [](const InspectionRecord& a,
           const InspectionRecord& b)
        {
            int pa = statusPriority(a.status);
            int pb = statusPriority(b.status);

            // 第一优先级：检测状态
            if (pa != pb)
            {
                return pa < pb;
            }

            // 第二优先级：耗时降序
            if (a.duration != b.duration)
            {
                return a.duration > b.duration;
            }

            // 第三优先级：编号升序
            return a.id < b.id;
        }
    );

    return result;
}
```

## **6.4 重点：四种检测状态如何进行排序？**

Day 6 中只有 `bool ok`，可以直接判断 NG 是否需要排在 OK 前面。

现在已经有四种状态，我们需要明确每种状态的显示优先级。

本次约定：

![[Pasted image 20261225172254.png]]
`statusPriority()` 将枚举状态转换为业务定义的显示优先级。

因此：

```
return pa < pb;
```

就可以使优先级数字较小的检测状态排在前面。

注意，这个优先级与枚举本身对应的整数值没有直接关系。

这也是为什么我们不直接使用：

```
return static_cast<int>(a.status) <
       static_cast<int>(b.status);
```

因为枚举值与业务排序规则是两个不同的概念。

另外，`statusPriority()` 前面的 `static` 表示这里的普通函数具有内部链接，只供当前 `.cpp` 文件内部使用。这与你之前在 C 语言中接触的文件作用域 `static` 函数类似。

# **七、第五步：编写主程序**

## **main.cpp**

```
#include "inspection_engine.h"
#include "inspection_system.h"

#include <iomanip>
#include <iostream>
#include <stdexcept>
#include <vector>

// ==================== 执行单次检测 ====================

void runInspection(
    const InspectionTask& task,
    const InspectionEngine& engine,
    InspectionSystem& system)
{
    // 默认状态为检测异常
    Status status = Status::ERROR;

    try
    {
        // 执行检测
        status = engine.inspect(task);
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

    // 创建并保存检测记录
    system.addRecord(
        {
            task.id,
            task.product,
            status,
            task.duration
        }
    );
}

// ==================== 输出多条记录 ====================

void printRecords(
    const std::vector<InspectionRecord>& records)
{
    for (const auto& r : records)
    {
        printRecord(r);
    }
}

// ==================== 主函数 ====================

int main()
{
    // 告警相关变量
    int consecutiveNG = 0;
    int alarmCount = 0;
    const int alarmThreshold = 3;

    // 创建模块对象
    InspectionEngine engine;
    InspectionSystem system;

    // 设置检测参数
    engine.setPassThreshold(80);

    // ==================== 注册回调 ====================

    system.setCallback(
        [&consecutiveNG, &alarmCount, alarmThreshold]
        (const InspectionRecord& r)
        {
            // 输出当前检测结果
            printRecord(r);

            // 连续 NG 计数
            if (r.status == Status::NG)
            {
                ++consecutiveNG;

                if (consecutiveNG == alarmThreshold)
                {
                    ++alarmCount;

                    std::cout << "ALARM\n";
                }
            }
            else
            {
                consecutiveNG = 0;
            }

            // 异常状态处理
            if (r.status == Status::ERROR)
            {
                std::cout << "Inspection error\n";
            }
            else if (r.status == Status::TIMEOUT)
            {
                std::cout << "Inspection timeout\n";
            }
        }
    );

    // ==================== 模拟检测任务 ====================

    const std::vector<InspectionTask> tasks =
    {
        {1, "A", 90, 120, true},
        {2, "A", 60, 180, true},
        {3, "A", 70, 250, true},
        {4, "A", 85, 50, false},
        {5, "A", 65, 220, true},
        {6, "A", 50, 260, true},
        {7, "A", 75, 310, true},
        {8, "A", 90, 500, true},
        {9, "A", 95, 150, true}
    };

    // ==================== 执行检测 ====================

    std::cout << "=== Inspection ===\n";

    for (const auto& task : tasks)
    {
        runInspection(task, engine, system);
    }

    // ==================== 统计信息 ====================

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

    std::cout << "Abnormal count: "
              << system.getAbnormalCount() << '\n';

    std::cout << "Product A count: "
              << system.countByProduct("A") << '\n';

    std::cout << "Slow count: "
              << system.countSlow(200) << '\n';

    std::cout << "Pass rate: "
              << std::fixed
              << std::setprecision(2)
              << system.getPassRate() << "%\n";

    std::cout << "Alarm count: "
              << alarmCount << '\n';

    // ==================== 第一条 NG ====================

    std::cout << "\n=== First NG ===\n";

    system.printFirstNG();

    // ==================== 全部 NG ====================

    std::cout << "\n=== All NG records ===\n";

    printRecords(system.getNGRecords());

    // ==================== 异常记录 ====================

    std::cout << "\n=== Abnormal records ===\n";

    printRecords(
        system.filterIf(
            [](const InspectionRecord& r)
            {
                return r.status == Status::ERROR ||
                       r.status == Status::TIMEOUT;
            }
        )
    );

    // ==================== 排序结果 ====================

    std::cout << "\n=== Sorted records ===\n";

    printRecords(system.getSortedRecords());

    // ==================== 原始记录 ====================

    std::cout << "\n=== Original records ===\n";

    system.printAll();

    return 0;
}
```

# **八、编译与运行多文件工程**

进入 `day07` 目录。

```
cd day07
```

编译：

```
g++ -std=c++17 -Wall -Wextra -Wpedantic -g \
    main.cpp \
    inspection_types.cpp \
    inspection_engine.cpp \
    inspection_system.cpp \
    -o day07
```

运行：

```
./day07
```

## **8.1 为什么不需要编译 .h 文件？**

头文件通过 `#include` 被包含进相应的 `.cpp` 文件中。

G++ 分别处理各个 `.cpp` 文件，再通过链接过程生成最终的可执行文件。
![[Pasted image 20261225172315.png]]
后续学习 Makefile 和 CMake 时，我们会进一步学习如何管理这种多文件工程的构建过程。

# **九、实际运行结果**

## **9.1 模拟检测过程**

```
=== Inspection ===
1 A OK 120ms
2 A NG 180ms
3 A NG 250ms
Runtime error: Camera not ready
4 A ERROR 50ms
Inspection error
5 A NG 220ms
6 A NG 260ms
7 A NG 310ms
ALARM
8 A TIMEOUT 500ms
Inspection timeout
9 A OK 150ms
```

## **9.2 统计结果**

```
=== Statistics ===
Total: 9
OK count: 2
NG count: 5
Error count: 1
Timeout count: 1
Abnormal count: 2
Product A count: 9
Slow count: 5
Pass rate: 28.57%
Alarm count: 1
```
## **9.3 查询结果**

```
=== First NG ===
2 A NG 180ms

=== All NG records ===
2 A NG 180ms
3 A NG 250ms
5 A NG 220ms
6 A NG 260ms
7 A NG 310ms

=== Abnormal records ===
4 A ERROR 50ms
8 A TIMEOUT 500ms
```

## **9.4 多条件排序结果**

```
=== Sorted records ===
7 A NG 310ms
6 A NG 260ms
3 A NG 250ms
5 A NG 220ms
2 A NG 180ms
4 A ERROR 50ms
8 A TIMEOUT 500ms
9 A OK 150ms
1 A OK 120ms
```
# **十、重点分析整个程序执行流程**

完整代码比较长，但你不需要从第一行开始逐行阅读。

阅读一个工程时，建议先找到 `main()`，然后根据调用关系逐步深入其他模块。

以第七条检测任务为例：

```
{7, "A", 75, 310, true}
```
可以尝试在自己的代码中通过 GDB 单步调试，观察调用是如何从一个模块进入另一个模块的。
# **十一、Day 7 工程代码审查**

现在从工程开发的角度，检查我们之前学习的知识是否得到了合理运用。

|知识点|项目中的应用|
|---|---|
|类与对象|`InspectionEngine`、`InspectionSystem`|
|STL 容器|保存任务与检测记录|
|const|只读参数与查询接口|
|Lambda|查询条件、排序比较、回调|
|std::function|保存检测完成回调|
|enum class|四种检测状态|
|异常处理|非法参数与相机异常|
|移动语义|回调注册与记录插入|
|函数模板|`countIf()`、`filterIf()`|
|Rule of Zero|利用标准库管理资源|
|多文件编程|头文件、源文件与模块划分|

## **11.1 为什么整个项目没有手动调用 new 和 delete？**

因为我们的资源都交给了标准库对象管理：

```
std::string product;

std::vector<InspectionRecord> records_;

std::function<void(const InspectionRecord&)> callback_;
```

这些类型自身已经实现了资源管理。

因此目前不需要手动编写析构函数、拷贝构造函数或移动构造函数。

这就是零法则在实际业务类中的表现。

## **11.2 当前工程还存在哪些不足？**

作为学习项目，它已经能够完整体现前七天的知识，但距离真正的工业质检终端还有很大的差距。

- 当前检测任务是模拟数据，没有真实相机和图像处理算法。
    
- 所有记录只保存在内存中，程序退出后不会保留。
    
- 当前仅支持单线程执行。
    
- 回调只支持一个注册对象，不能直接管理多个订阅者。
    
- 回调不能长期保留容器元素的引用，也不能在执行期间再次添加记录导致引用失效。
    
- `InspectionSystem` 虽然可以隐式复制，但复制后的回调可能仍引用原来的外部变量，因此实际设计中需要进一步明确复制策略。
    
- 400ms 超时判断是通过模拟数据实现的，不是真正的超时控制机制。



这十道题综合了过去的学习内容，请尽量用自己的话回答。

1. 为什么 `inspect()` 的参数使用 `const InspectionTask&`？
	使用引用传参可以避免复制整个对象，降低不必要的拷贝开销；使用 const 则是因为函数只需要读取任务数据，不需要修改它，同时能够让编译器检查不合理的修改操作。
2. 拷贝构造函数与拷贝赋值运算符有什么区别？
	拷贝构造相当于用一个已有对象去初始化一个对象，拷贝构造函数就是去干这个事情的，而拷贝赋值运算符就是对一个已有对象拷贝赋值另外一个已有对象
3. `std::move()` 本身是否会转移资源？它真正的作用是什么？
	它本身不会转移资源，实际上它发生的是一种类型转换，把左值转换成右值。而这种转换往往是一种显示的进行移动构造的标志，它往往是通过函数重载的方式去起作用的
4. 为什么具名右值引用参数在函数内部仍然是左值？
	右值引用是变量的声明类型，而左值、右值是表达式的值类别。具名右值引用通过其名称访问时属于左值表达式，因此在需要继续传递移动语义时，通常需要使用 std::move 将其转换为将亡值。
5. 为什么使用 `enum class` 替代 `bool ok`？
	枚举是因为有不止两种状态，使用类枚举是因为防止重名以及防止隐式转化为整数，能独立的表示不同类之间的枚举。
6. 异常发生时，RAII 对象为什么能够自动释放资源？
	当异常传播并导致栈展开时，已经完成构造的局部 RAII 对象会被析构。由于 RAII 将资源的生命周期与对象的生命周期绑定，所以析构函数会自动释放所管理的资源，从而避免资源泄漏。
7. 为什么 `countIf()` 和 `filterIf()` 的定义需要保留在头文件中？
	模板需要根据具体的模板参数在编译期间进行实例化。为了让编译器在实例化时能够获取完整的模板定义，通常将模板的声明和定义都放在头文件中。
8. 为什么回调成员使用 `std::function`，而通用查询使用函数模板？
	通用查询中的 Lambda 只需要在当前函数调用期间使用，因此可以通过函数模板进行类型推导，减少包装和间接调用开销。回调函数需要长期保存，并且可能被替换成不同类型的 Lambda，因此使用 std::function 提供统一的可调用对象存储接口。
9. 为什么 `addRecord()` 移动记录后，使用 `records_.back()` 执行回调？
	使用 `records_.back()` 作为回调参数，可以避免读取移动后未指定的成员值。
10. 为什么 `InspectionSystem` 不需要手动编写析构函数？这体现了什么设计原则？
	InspectionSystem 的成员变量 vector 和 std::function 已经通过 RAII 管理各自的资源。编译器生成的析构函数会自动调用成员对象的析构函数，因此不需要手动编写资源释放逻辑。这体现了现代 C++ 的 Rule of Zero 设计原则。
















