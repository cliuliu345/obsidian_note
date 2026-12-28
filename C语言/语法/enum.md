---
复习日期: 2026-12-23
首次学习日期: 2026-12-22
最近学习日期: 2026-12-22
---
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

