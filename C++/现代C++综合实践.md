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