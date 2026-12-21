---
复习日期: 2026-12-22
首次学习日期: 2026-12-21
最近学习日期: 2026-12-21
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











