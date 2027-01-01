# Geometric Objects

[TOC]

## Basic Properties

本协议独立于顶层容器结构，用于规范几何体对象的标准化描述。任意几何体对象均支持附加以下通用属性。

### Bounds

对象自身的 `bounds` 定义于局部参考系中，语义为**几何裁剪框（clipping box）**。

```json
{
  "id": {
    "bounds": {
      "pmin": [0.0, 0.0, 0.0],
      "pmax": [1.0, 1.0, 1.0]
    },
    "solver_hints": {},
    "metadata": {}
  }
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `bounds` | `object` | 否 | — | 局部参考系下的几何裁剪框 |
| `bounds.pmin` | `number[D]` | 是 | — | 裁剪框最小角点坐标（$D$ 维） |
| `bounds.pmax` | `number[D]` | 是 | — | 裁剪框最大角点坐标（$D$ 维） |
| `solver_hints` | `object` | 否 | — | 渲染器或求交器专用数值调参（如 `samples`、`newton_tol`、`step`） |
| `metadata` | `object` | 否 | — | 标签、名称等扩展属性 |

### Transform

世界坐标系的维度 $D$ 默认取所有元素中的最高维度。`transform` 与 `frame` 互斥，不可同时指定。

**方式 1：同维刚体/仿射变换（`transform`）**

```json
{
  "id": {
    "transform": [
      [1.0, 0.0, 0.0, 0.0],
      [0.0, 1.0, 0.0, 0.0],
      [0.0, 0.0, 1.0, 0.0],
      [0.0, 0.0, 0.0, 1.0]
    ]
  }
}
```

**方式 2：低维嵌入高维局部标架（`frame`）**

```json
{
  "id": {
    "frame": {
      "origin": [0.0, 0.0, 0.0],
      "axes": [
        [1.0, 0.0, 0.0],
        [0.0, 1.0, 0.0]
      ]
    }
  }
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `transform` | `number[D+1][D+1] \| object` | 否 | — | 同维刚体/仿射变换（支持直接矩阵或结构化 TRS）；表示局部坐标系到世界坐标系（local-to-world）的变换，矩阵形式为行主序二维数组，采用列向量左乘 |
| `frame` | `object` | 否 | — | 低维 $d$ 嵌入高维 $D$ 的局部标架；仅当 $d < D$ 时可用，省略时默认补零嵌入前 $d$ 个坐标轴 |
| `frame.origin` | `number[D]` | 否 | 全 `0` | $D$ 维标架原点向量 |
| `frame.axes` | `number[d][D]` | 是 | — | $d$ 个两两正交的 $D$ 维单位向量 |

### Generators

成型算子用于通过低维截面与路径或运动参数构造高维几何体，包含 `extrude`、`revolve` 与 `sweep` 三类。

**1. 拉伸（`extrude`）**

```json
{
  "type": "extrude",
  "profile": "profile_id",
  "vector": [0.0, 0.0, 1.0],
  "symmetric": false,
  "capped": true
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"extrude"` | 是 | — | 算子类型标识 |
| `profile` | `string` | 是 | — | 截面对象引用（`ref_id`） |
| `vector` | `number[D]` | 是 | — | 拉伸方向与长度向量（任意方向与长度） |
| `symmetric` | `boolean` | 是 | — | 是否沿向量正反双向对称拉伸 |
| `capped` | `boolean` | 是 | — | 是否封闭两端端面 |

**2. 旋转成型（`revolve`）**

```json
{
  "type": "revolve",
  "profile": "profile_id",
  "axis": {
    "origin": [0.0, 0.0, 0.0],
    "direction": [0.0, 0.0, 1.0]
  },
  "angle": 6.283185307179586,
  "capped": true
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"revolve"` | 是 | — | 算子类型标识 |
| `profile` | `string` | 是 | — | 截面对象引用（`ref_id`） |
| `axis` | `object` | 是 | — | 旋转轴定义 |
| `axis.origin` | `number[D]` | 是 | — | 旋转轴上一点 |
| `axis.direction` | `number[D]` | 是 | — | 旋转轴方向向量 |
| `angle` | `number` | 是 | — | 旋转角度 |
| `capped` | `boolean` | 是 | — | 是否封闭起止端面 |

**3. 沿路径扫掠（`sweep`）**

```json
{
  "type": "sweep",
  "profile": "profile_id",
  "path": "path_id",
  "frame_mode": "rotation_minimizing",
  "caps": "flat",
  "scale_expr": "1.0"
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"sweep"` | 是 | — | 算子类型标识 |
| `profile` | `string` | 是 | — | 截面对象引用（`ref_id`，任意 2D 截面或圆） |
| `path` | `string` | 是 | — | 扫掠路径引用（`ref_id`，1D 曲线或路径） |
| `frame_mode` | `"rotation_minimizing" \| "frenet" \| "up_vector"` | 是 | — | 沿路径移动的局部标架模式 |
| `caps` | `"none" \| "flat" \| "spherical"` | 是 | — | 端面封闭形式 |
| `scale_expr` | `string` | 否 | — | 变截面缩放表达式 |

### Topology

```json
{
  "id": {
    "topology": "solid"
  }
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `topology` | `"solid" \| "shell"` | 否 | 随类型确定 | 几何体的拓扑维度解释方式，各几何类型具有确定的默认值 |

- `"solid"`：表示全维实心区域（$k = D$；对隐式场取下水平集 $F(x) \le 0$）。
- `"shell"`：表示余维 $1$ 的边界或零等值面（$k = D - 1$，零厚度；当 $D = 2$ 时解析为 `wire`，当 $D = 3$ 时解析为 `surface`）。

## Line

用于表示直线、射线与线段。

**1. 线段（`segment`）与直线（`line`）**

```json
{
  "type": "line",
  "kind": "segment",
  "points": [
    [0.0, 0.0, 0.0],
    [1.0, 0.0, 0.0]
  ]
}
```

```json
{
  "type": "line",
  "kind": "line",
  "points": [
    [0.0, 0.0, 0.0],
    [1.0, 0.0, 0.0]
  ]
}
```

**2. 射线（`ray`）**

```json
{
  "type": "line",
  "kind": "ray",
  "origin": [0.0, 0.0, 0.0],
  "direction": [1.0, 0.0, 0.0]
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"line"` | 是 | — | 几何体类型标识 |
| `kind` | `"line" \| "ray" \| "segment"` | 是 | — | 线型类别：直线、射线或线段 |
| `points` | `number[2][D]` | 条件必填 | — | 仅 `kind` 为 `"line"` 或 `"segment"` 时使用；包含两个 $D$ 维点 $[P_0, P_1]$，且须满足 $P_1 \ne P_0$ |
| `origin` | `number[D]` | 条件必填 | — | 仅 `kind` 为 `"ray"` 时使用；射线起点坐标（$D$ 维） |
| `direction` | `number[D]` | 条件必填 | — | 仅 `kind` 为 `"ray"` 时使用；射线方向向量（$D$ 维） |

## Curve

### Arc

```json
{
  "type": "arc",
  "center": [0.0, 0.0],
  "r": 1.0,
  "u": [1.0, 0.0],
  "v": [0.0, 1.0],
  "start_angle": 0.0,
  "sweep": 1.5707963267948966
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"arc"` | 是 | — | 几何体类型标识 |
| `center` | `number[D]` | 是 | — | 圆心坐标（$D$ 维） |
| `r` | `number` | 是 | — | 半径，须为正实数 |
| `u` | `number[D]` | 条件必填 | `[1, 0]`（$D = 2$） | 平面第一基向量；当 $D = 2$ 时可选 |
| `v` | `number[D]` | 条件必填 | `[0, 1]`（$D = 2$） | 平面第二基向量；当 $D = 2$ 时可选 |
| `start_angle` | `number` | 否 | `0` | 起始角（弧度制，主要用于 $D = 2$ 时的便捷表示） |
| `sweep` | `number` | 是 | — | 扫掠角（弧度制），取值范围为 $[-2\pi, 2\pi]$ 且非零 |

### Bezier Curve

```json
{
  "type": "bezier",
  "points": [
    [0.0, 0.0],
    [0.5, 1.0],
    [1.0, 0.0]
  ],
  "weights": [1.0, 1.0, 1.0],
  "t_range": [0.0, 1.0]
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"bezier"` | 是 | — | 几何体类型标识 |
| `points` | `number[][D]` | 是 | — | 控制点序列 |
| `weights` | `number[]` | 否 | 全 `1` | 有理 Bézier 权重序列；长度须等于 `points` 长度，且各项均须大于 $0$ |
| `t_range` | `[number, number]` | 否 | `[0, 1]` | 参数子区间裁剪范围 |

## Triangle

以三维空间为例，给定三个顶点 $p_1, p_2, p_3 \in \mathbb{R}^3$，令 $e_1 = p_2 - p_1$，$e_2 = p_3 - p_1$，则实心三角形为 $2$-单纯形：

$$
T = \left\{ p_1 + u e_1 + v e_2 \mid u \ge 0,\ v \ge 0,\ u + v \le 1 \right\}.
$$

当三顶点不共线时，其单位法向量与面积分别为：

$$
n = \frac{e_1 \times e_2}{\|e_1 \times e_2\|},
\qquad
A = \frac{1}{2}\|e_1 \times e_2\|.
$$

三角形为紧凸集，其精确 AABB 即各顶点的逐坐标最小值与最大值。

- $p_1, p_2, p_3 \in \mathbb{R}^3$ 为三角形顶点。
- 非退化条件为 $\|(p_2 - p_1) \times (p_3 - p_1)\| > 0$。

```json
{
  "type": "triangle",
  "points": [
    [0.0, 0.0, 0.0],
    [1.0, 0.0, 0.0],
    [0.0, 1.0, 0.0]
  ]
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"triangle"` | 是 | — | 几何体类型标识 |
| `points` | `number[3][D]` | 是 | — | 三个 $D$ 维顶点 $[P_0, P_1, P_2]$，满足 $P_1 \ne P_0$ 且 $P_2 \ne P_1$ |

## Sphere

球面为余维 $1$ 的水平集，涵盖圆（2D）、球面（3D）及超球面（高维）：

$$
S(c, r) = \left\{ x \in \mathbb{R}^D \mid F(x) = \|x - c\|^2 - r^2 = 0 \right\}.
$$

其单位外法向量为：

$$
n(p) = \frac{p - c}{\|p - c\|}.
$$

在三维空间中，其表面积为 $A = 4\pi r^2$。

- $c \in \mathbb{R}^D$ 为球心。
- $r \in \mathbb{R}_{>0}$ 为半径。
- `position` 作为 `center` 的兼容别名予以接受。
- 引擎的规范类型标识为 `sphere`；Studio 会将编辑态名称 `hypersphere` 归一化为 `sphere`。

```json
{
  "type": "sphere",
  "center": [0.0, 0.0, 0.0],
  "r": 1.0
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"sphere"` | 是 | — | 几何体类型标识（编辑态名称 `hypersphere` 将被归一化为 `sphere`） |
| `center` | `number[D]` | 是 | — | 球心坐标（$D$ 个有限实数）；兼容别名 `position` |
| `r` | `number` | 是 | — | 半径，须为正实数 |

## Convex Hull

```json
{
  "type": "convex_hull",
  "points": [
    [0.0, 0.0, 0.0],
    [1.0, 0.0, 0.0],
    [0.0, 1.0, 0.0],
    [0.0, 0.0, 1.0]
  ]
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"convex_hull"` | 是 | — | 几何体类型标识 |
| `points` | `number[][D]` | 是 | — | 构成凸包的 $D$ 维顶点集合（维度为 $D \times \text{点数}$） |

### Axis-Aligned Cuboid

轴对齐超长方体为紧凸集：

$$
C = \left\{ x \in \mathbb{R}^D \mid p_{\min,i} \le x_i \le p_{\max,i},\ i = 1, \ldots, D \right\}.
$$

其边界由 $2D$ 个轴对齐的 $(D - 1)$ 维面组成，具有有限且精确的 AABB $[p_{\min}, p_{\max}]$，外法向量在各面上分片恒定，取值为 $\pm e_i$。在三维空间中，其表面积为：

$$
A = 2(\Delta x\,\Delta y + \Delta x\,\Delta z + \Delta y\,\Delta z).
$$

- $p_{\min}, p_{\max} \in \mathbb{R}^D$ 为 AABB 的一对对角顶点。
- 对任意坐标轴 $i$，须满足不变式 $p_{\min,i} < p_{\max,i}$。

```json
{
  "type": "cuboid",
  "pmin": [0.0, 0.0, 0.0],
  "pmax": [1.0, 1.0, 1.0]
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"cuboid"` | 是 | — | 几何体类型标识 |
| `pmin` | `number[D]` | 是 | — | 最小角点坐标（$D$ 个有限实数） |
| `pmax` | `number[D]` | 是 | — | 最大角点坐标（$D$ 个有限实数），各轴须满足 $p_{\min,i} < p_{\max,i}$ |

## Polygon

`outer` 与 `holes` 中的每个轮廓均支持传入有序顶点数组，或引用一个满足 `closed: true` 的 `path` 对象，从而与 `Curve` 及 `path` 体系兼容。

```json
{
  "type": "polygon",
  "outer": [
    [0.0, 0.0],
    [4.0, 0.0],
    [4.0, 4.0],
    [0.0, 4.0]
  ],
  "holes": [
    [
      [1.0, 1.0],
      [2.0, 1.0],
      [2.0, 2.0],
      [1.0, 2.0]
    ]
  ],
  "fill_rule": "even_odd"
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"polygon"` | 是 | — | 几何体类型标识 |
| `outer` | `number[][D] \| string` | 是 | — | 外轮廓；为顶点数组时须包含不少于 $3$ 个有序 $D$ 维顶点（隐式闭合），亦可为 `closed: true` 的 `path` 引用 |
| `holes` | `(number[][D] \| string)[]` | 否 | `[]` | 内孔轮廓列表；每项为顶点数组时须包含不少于 $3$ 个有序 $D$ 维顶点且严格位于 `outer` 内部，亦可为 `closed: true` 的 `path` 引用 |
| `fill_rule` | `"even_odd" \| "nonzero"` | 否 | `"even_odd"` | 填充规则（仅在需要支持嵌套岛或自交情形时生效） |

## Polynomial Equation

多项式方程的一般形式如下：

$$
\begin{align*}
f(x) &= \sum_{i=0}^{n} a_i x^i \tag{one variable} \\
f(\boldsymbol{x}) &= \sum_{\substack{\boldsymbol{i}=(0,\ldots,0)_n\\ i_j \le i_k,\ \forall j \le k}}^{(\dim,\ldots,\dim)_n}
\left(a_{\boldsymbol{i}} \cdot \prod_{\substack{i_j \in \boldsymbol{i} \\ x_0 := 1}} x_{i_j}\right) \tag{multi-variate}
\end{align*}
$$

**方式 1：稀疏项列表表示**

- `degree` 须为正整数，且与所有项的最大指数和一致。
- `terms` 须为非空稀疏项列表。

```json
{
  "type": "polynomial",
  "degree": 2,
  "terms": [
    { "index": [2, 0, 0], "value": 1.0 },
    { "index": [0, 2, 0], "value": 1.0 },
    { "index": [0, 0, 2], "value": 1.0 },
    { "index": [0, 0, 0], "value": -1.0 }
  ]
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"polynomial"` | 是 | — | 几何体类型标识 |
| `degree` | `integer` | 是 | — | 多项式次数，须为正整数且等于最大指数和 |
| `terms` | `object[]` | 是 | — | 非空稀疏单项式列表 |
| `terms[].index` | `integer[D]` | 是 | — | 各坐标维度的指数向量（$D$ 维） |
| `terms[].value` | `number` | 是 | — | 单项式系数 |

**方式 2：二次型矩阵表示**

对应方程：

$$
x^T A x + b^T x + c = 0.
$$

```json
{
  "type": "polynomial",
  "terms": {
    "A": [
      [1.0, 0.0, 0.0],
      [0.0, 1.0, 0.0],
      [0.0, 0.0, 1.0]
    ],
    "b": [0.0, 0.0, 0.0],
    "c": -1.0
  }
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"polynomial"` | 是 | — | 几何体类型标识 |
| `terms` | `object` | 是 | — | 二次型系数对象 |
| `terms.A` | `number[D][D]` | 是 | — | 二次项系数矩阵 $A$ |
| `terms.b` | `number[D]` | 是 | — | 一次项系数向量 $b$ |
| `terms.c` | `number` | 是 | — | 常数项 $c$ |

### Plane

对应超平面方程：

$$
a^T x + b = 0.
$$

```json
{
  "type": "plane",
  "terms": {
    "a": [0.0, 0.0, 1.0],
    "b": 1.0
  }
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"plane"` | 是 | — | 几何体类型标识 |
| `terms` | `object` | 是 | — | 平面方程系数对象 |
| `terms.a` | `number[D]` | 是 | — | 法向量系数 $a$ |
| `terms.b` | `number` | 是 | — | 常数项 $b$ |

## Implicit Equation

隐式曲面定义为三维标量场的零水平集：

$$
S = \left\{ x \in \mathbb{R}^3 \mid F(x) = 0 \right\}.
$$

在满足 $\nabla F \ne 0$ 的正则点处，梯度 $\nabla F$ 垂直于水平集；奇异点同时满足 $F = 0$ 与 $\nabla F = 0$。标量场 $F: \mathbb{R}^3 \to \mathbb{R}$ 由 `field.type` 指定，目前已实现的标量场族包括：

- `expr`：用户自定义表达式 $F(x, y, z)$。
- `gyroid`：

  $$
  F(x, y, z) = \sin(fx)\cos(fy) + \sin(fy)\cos(fz) + \sin(fz)\cos(fx) - o.
  $$

- `lp_power_sum`：

  $$
  F(x, y, z) = |x|^p + |y|^p + |z|^p - r.
  $$

- `metaballs`：

  $$
  F(x) = -\sum\limits_i w_i \exp\!\left(-k\|x - c_i\|^2\right) + \mathrm{iso}.
  $$

表达式求值环境内置变量与常量 `x`、`y`、`z`、`pi`、`e`，以及函数 `abs`、`sqrt`、`sin`、`cos`、`tan`、`asin`、`acos`、`atan`、`atan2`、`sinh`、`cosh`、`tanh`、`exp`、`log`、`log10`、`floor`、`ceil`、`round`、`pow`、`min`、`max`、`clamp` 与 `sign`。自定义常量不得覆盖上述保留名称。若未提供显式梯度，工厂将优先尝试符号求导；若符号求导不可用，几何体将回退至中心有限差分法计算法向量。

**外层结构**

```json
{
  "type": "implicit_equation",
  "field": {
    "type": "gyroid",
    "frequency": 1.0,
    "offset": 0.0
  }
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"implicit_equation"` | 是 | — | 几何体类型标识 |
| `field` | `object` | 是 | — | 标量场定义对象，`field.type` 取值为 `"expr" \| "gyroid" \| "lp_power_sum" \| "metaballs"` |

**标量场子类型 1：`expr`**

```json
{
  "type": "expr",
  "expr": "F(x, y, z)",
  "constants": {
    "name": 1.0
  },
  "gradient": {
    "x": "dF/dx",
    "y": "dF/dy",
    "z": "dF/dz"
  }
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"expr"` | 是 | — | 标量场类型标识 |
| `expr` | `string` | 是 | — | 标量场表达式 $F(x, y, z)$ |
| `constants` | `Record<string, number>` | 否 | — | 自定义常量映射表，键名不得覆盖保留名称 |
| `gradient` | `{ x: string, y: string, z: string }` | 否 | — | 显式偏导表达式（$\partial F/\partial x$、$\partial F/\partial y$、$\partial F/\partial z$） |

**标量场子类型 2：`gyroid`**

```json
{
  "type": "gyroid",
  "frequency": 1.0,
  "offset": 0.0
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"gyroid"` | 是 | — | 标量场类型标识 |
| `frequency` | `number` | 是 | — | 频率 $f$，须为正实数 |
| `offset` | `number` | 是 | — | 偏移量 $o$，须为有限实数 |

**标量场子类型 3：`lp_power_sum`**

```json
{
  "type": "lp_power_sum",
  "power": 2.0,
  "radius": 1.0,
  "gradient_epsilon": 1e-12
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"lp_power_sum"` | 是 | — | 标量场类型标识 |
| `power` | `number` | 是 | — | 幂指数 $p$，须为正实数 |
| `radius` | `number` | 是 | — | 阈值 $r$，须为正实数 |
| `gradient_epsilon` | `number` | 否 | `1e-12` | 梯度计算正则化微调量，须为正实数 |

**标量场子类型 4：`metaballs`**

```json
{
  "type": "metaballs",
  "k": 1.0,
  "iso": 0.5,
  "balls": [
    {
      "weight": 1.0,
      "center": [0.0, 0.0, 0.0]
    }
  ]
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"metaballs"` | 是 | — | 标量场类型标识 |
| `k` | `number` | 是 | — | 高斯衰减系数 $k$，须为正实数 |
| `iso` | `number` | 是 | — | 等值面阈值 $\mathrm{iso}$，须为有限实数 |
| `balls` | `object[]` | 是 | — | 元球列表 |
| `balls[].weight` | `number` | 是 | — | 元球权重 $w_i$，须为有限实数 |
| `balls[].center` | `number[3]` | 是 | — | 元球球心 $c_i$（严格为 $3$ 维坐标） |

## Parametric Surface

参数曲面为二维参数域在如下映射下的像：

$$
P: U \times V \subset \mathbb{R}^2 \longrightarrow \mathbb{R}^3.
$$

在正则点处，偏导向量 $P_u$ 与 $P_v$ 线性无关并张成切平面，其定向单位法向量为：

$$
n(u, v) = \frac{P_u \times P_v}{\|P_u \times P_v\|}.
$$

```json
{
  "type": "parametric_equation",
  "surface": {
    "type": "expr",
    "x": "x(u, v)",
    "y": "y(u, v)",
    "z": "z(u, v)",
    "constants": {
      "name": 1.0
    },
    "derivative": {
      "du": {
        "x": "dx/du",
        "y": "dy/du",
        "z": "dz/du"
      },
      "dv": {
        "x": "dx/dv",
        "y": "dy/dv",
        "z": "dz/dv"
      }
    }
  },
  "u_range": [0.0, 1.0],
  "v_range": [0.0, 1.0]
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"parametric_equation"` | 是 | — | 几何体类型标识 |
| `surface` | `object` | 是 | — | 曲面表达式定义对象 |
| `surface.type` | `"expr"` | 是 | — | 曲面定义类型标识 |
| `surface.x` | `string` | 是 | — | $x(u, v)$ 坐标表达式 |
| `surface.y` | `string` | 是 | — | $y(u, v)$ 坐标表达式 |
| `surface.z` | `string` | 是 | — | $z(u, v)$ 坐标表达式 |
| `surface.constants` | `Record<string, number>` | 否 | — | 自定义常量映射表 |
| `surface.derivative` | `object` | 否 | — | 显式偏导数表达式对象 |
| `surface.derivative.du` | `{ x: string, y: string, z: string }` | 否 | — | 对 $u$ 的偏导表达式（$\partial x/\partial u$、$\partial y/\partial u$、$\partial z/\partial u$） |
| `surface.derivative.dv` | `{ x: string, y: string, z: string }` | 否 | — | 对 $v$ 的偏导表达式（$\partial x/\partial v$、$\partial y/\partial v$、$\partial z/\partial v$） |
| `u_range` | `[number, number]` | 否 | `[0, 1]` | 参数 $u$ 的取值区间 $[u_{\min}, u_{\max}]$ |
| `v_range` | `[number, number]` | 否 | `[0, 1]` | 参数 $v$ 的取值区间 $[v_{\min}, v_{\max}]$ |

## Parametric Curve

该几何体并非零宽度曲线。给定脊线 $C: I \to \mathbb{R}^3$ 与正半径函数 $r: I \to \mathbb{R}_{>0}$，其定义为扫掠球体并集的边界：

$$
S = \partial \bigcup_{t \in I} B(C(t), r(t)).
$$

该构造对应带球形端盖的变半径管状曲面（canal surface）。数值选定包络球上某点的单位法向量为：

$$
n(p, t^*) = \frac{p - C(t^*)}{\|p - C(t^*)\|}.
$$

受脊线 $C$ 的曲率及半径函数 $r$ 变化率影响，扫掠并集可能发生自交或产生包络奇点。

- $I = [t_{\min}, t_{\max}]$ 为单调递增区间。
- $C(t) = (x(t), y(t), z(t)) \in \mathbb{R}^3$ 为脊线。
- $r(t) > 0$ 可为常数或表达式；`r` 作为 `radius` 的兼容别名予以接受。

```json
{
  "type": "parametric_curve",
  "curve": {
    "type": "expr",
    "x": "x(t)",
    "y": "y(t)",
    "z": "z(t)",
    "radius": 0.1,
    "constants": {
      "name": 1.0
    },
    "derivative": {
      "x": "dx/dt",
      "y": "dy/dt",
      "z": "dz/dt"
    }
  },
  "t_range": [0.0, 1.0]
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"parametric_curve"` | 是 | — | 几何体类型标识 |
| `curve` | `object` | 是 | — | 曲线定义对象 |
| `curve.type` | `"expr"` | 是 | — | 曲线定义类型标识 |
| `curve.x` | `string` | 是 | — | $x(t)$ 坐标表达式 |
| `curve.y` | `string` | 是 | — | $y(t)$ 坐标表达式 |
| `curve.z` | `string` | 是 | — | $z(t)$ 坐标表达式 |
| `curve.radius` | `number \| string` | 是 | — | 半径函数 $r(t) > 0$（正实数或表达式）；兼容别名 `r` |
| `curve.constants` | `Record<string, number>` | 否 | — | 自定义常量映射表 |
| `curve.derivative` | `{ x: string, y: string, z: string }` | 否 | — | 显式导数表达式（$\mathrm{d}x/\mathrm{d}t$、$\mathrm{d}y/\mathrm{d}t$、$\mathrm{d}z/\mathrm{d}t$） |
| `t_range` | `[number, number]` | 否 | `[0, 1]` | 参数 $t$ 的取值区间 $[t_{\min}, t_{\max}]$ |

## Triangulated Surface Mesh

STL 文件表示有限个三角形的并集：

$$
M = \bigcup_{j=1}^{N} T_j,
$$

其中每个 $T_j$ 为 $\mathbb{R}^3$ 中的欧几里得 $2$-单纯形。仅当所有面片具有一致定向且满足相应的边关联条件时，该并集才构成封闭可定向二维流形；STL 格式本身不保证上述性质。

STL 属于导入器而非独立运行时几何体（Shape）。导入时，每个面片将转换为 `shape.Triangle`，文件内存储的法向量将被忽略，最终法向量由变换后的顶点重新计算。

**方式 1：内联索引网格**

```json
{
  "type": "triangle_mesh",
  "vertices": [
    [0.0, 0.0, 0.0],
    [1.0, 0.0, 0.0],
    [0.0, 1.0, 0.0]
  ],
  "faces": [
    [0, 1, 2]
  ],
  "vertex_normals": [
    [0.0, 0.0, 1.0],
    [0.0, 0.0, 1.0],
    [0.0, 0.0, 1.0]
  ],
  "uvs": [
    [0.0, 0.0],
    [1.0, 0.0],
    [0.0, 1.0]
  ]
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"triangle_mesh"` | 是 | — | 几何体类型标识 |
| `vertices` | `number[][D]` | 是 | — | $D$ 维顶点坐标列表 |
| `faces` | `integer[3][]` | 是 | — | 三角面片顶点索引列表；每项包含 $3$ 个互异顶点索引，逆时针（CCW）绕序定义正面 |
| `vertex_normals` | `number[][D]` | 否 | — | 顶点法向量列表；长度须等于 `vertices` 长度，每项为 $D$ 维单位向量 |
| `uvs` | `[number, number][]` | 否 | — | 顶点纹理坐标列表；长度须等于 `vertices` 长度，每项为 `[u, v]` |

**方式 2：外部网格资产**

```json
{
  "type": "triangle_mesh",
  "source": {
    "format": "stl",
    "uri": "path/to/model.stl"
  }
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"triangle_mesh"` | 是 | — | 几何体类型标识 |
| `source` | `object` | 是 | — | 外部网格资产引用对象 |
| `source.format` | `"stl" \| "obj" \| "ply" \| "gltf"` | 是 | — | 网格资产格式 |
| `source.uri` | `string` | 是 | — | 网格资产路径或 URI |

## Composite Objects

组合类型支持无限层级嵌套，对象间的引用关联图须为有向无环图（DAG）。被下文任一组合类型引用的子对象不再作为独立顶层对象。

### Group

`group` 采用 ID 引用方式组合子对象，不直接内嵌几何体定义。

```json
{
  "type": "group",
  "items": [
    {
      "ref_id": "geometric_objects_id_1",
      "transform": [
        [1.0, 0.0, 0.0, 0.0],
        [0.0, 1.0, 0.0, 0.0],
        [0.0, 0.0, 1.0, 0.0],
        [0.0, 0.0, 0.0, 1.0]
      ],
      "bounds": {
        "pmin": [0.0, 0.0, 0.0],
        "pmax": [1.0, 1.0, 1.0]
      }
    }
  ]
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"group"` | 是 | — | 几何体类型标识 |
| `items` | `object[]` | 是 | — | 子对象引用项列表 |
| `items[].ref_id` | `string` | 是 | — | 被引用几何体的对象 ID |
| `items[].transform` | `number[D+1][D+1]` | 否 | — | 子对象变换矩阵 |
| `items[].bounds` | `{ pmin: number[D], pmax: number[D] }` | 否 | — | 几何裁剪边界，定义于 `ref_id` 的局部参考系中，并与 `ref_id` 自身的 `bounds` 取交集 |

### Array

阵列（Array）是具有内部索引次序的几何组合对象。

```json
{
  "type": "array",
  "axes": [
    {
      "name": "x",
      "range": [0, 9],
      "periodic": false,
      "step_transform": [
        [1.0, 0.0, 0.0, 1.0],
        [0.0, 1.0, 0.0, 0.0],
        [0.0, 0.0, 1.0, 0.0],
        [0.0, 0.0, 0.0, 1.0]
      ]
    },
    {
      "name": "y",
      "range": [0, 9],
      "periodic": false
    },
    {
      "name": "z",
      "range": [0, 9],
      "periodic": false
    }
  ],
  "default": {
    "ref_id": "unit_standard",
    "transform": [
      [1.0, 0.0, 0.0, 0.0],
      [0.0, 1.0, 0.0, 0.0],
      [0.0, 0.0, 1.0, 0.0],
      [0.0, 0.0, 0.0, 1.0]
    ]
  },
  "items": [
    {
      "index": [1, 2, 3],
      "ref_id": "seg_1",
      "transform": [
        [1.0, 0.0, 0.0, 0.0],
        [0.0, 1.0, 0.0, 0.0],
        [0.0, 0.0, 1.0, 0.0],
        [0.0, 0.0, 0.0, 1.0]
      ],
      "bounds": {
        "pmin": [0.0, 0.0, 0.0],
        "pmax": [1.0, 1.0, 1.0]
      }
    },
    {
      "index": [1, 2, 4],
      "ref_id": "arc_1"
    }
  ]
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"array"` | 是 | — | 几何体类型标识 |
| `axes` | `object[]` | 否 | — | 定义 $K$ 个索引轴的逻辑尺寸、周期性与空间映射；省略时退化为纯稀疏逻辑索引 |
| `axes[].name` | `string` | 否 | — | 轴语义标签（如 `"floor"`、`"row"`、`"ring"`） |
| `axes[].range` | `[integer, integer]` | 否 | — | 闭区间整数范围 `[min, max]`（支持负索引） |
| `axes[].periodic` | `boolean` | 否 | — | 为 `true` 时表示首尾循环邻接（如环形或环面阵列） |
| `axes[].step_transform` | `number[D+1][D+1]` | 否 | — | 单步变换矩阵 $M_a$ |
| `default` | `object` | 否 | — | 稠密或半稠密场景的默认单元模板（须配合 `axes[*].range` 使用） |
| `default.ref_id` | `string` | 是 | — | 默认引用的几何体 ID |
| `default.transform` | `number[D+1][D+1]` | 否 | — | 默认格内局部变换 $T_0$ |
| `items` | `object[]` | 是 | — | 稀疏元素列表，或针对 `default` 的局部覆写项 |
| `items[].index` | `integer[K]` | 是 | — | $K$ 维整数索引 |
| `items[].ref_id` | `string \| null` | 否 | — | 引用的几何体 ID；为 `null` 时表示将该格从 `default` 中置空剔除 |
| `items[].transform` | `number[D+1][D+1]` | 否 | — | 格内局部变换 $T_{\text{item}}$ |
| `items[].bounds` | `{ pmin: number[D], pmax: number[D] }` | 否 | — | 该格实例的几何裁剪框 |

**语义约束**

- **索引唯一性（单射约束）**：同一 `index` 至多出现一次（若同一单元内需放置多个对象，应先封装为 `group` 后再引用）。该约束保证了 `array[i, j, k]` 的 $O(1)$ 唯一寻址，同时确保覆写 `default` 与 `"ref_id": null` 的置空语义清晰且无冲突。
- **索引同维约束**：同一 `array` 中所有 `items[*].index` 的长度必须一致（均为 $K \ge 1$ 个整数）；若定义了 `axes`，则必须满足 `len(axes) == K`。
- **变换乘法顺序约定**：对于索引 $i = (i_0, \dots, i_{K-1})$，世界变换统一定义为

  $$
  T(i) = M_0^{i_0} M_1^{i_1} \cdots M_{K-1}^{i_{K-1}} \cdot T_{\text{item}},
  $$

  以此明确左乘顺序，消除多轴旋转与平移不可交换带来的歧义。
- **负索引约束**：若某轴存在负索引且定义了 `step_transform`，则矩阵 $M_a$ 必须可逆。
- **`default` 与 `items` 的覆写规则**：
  - 使用 `default` 时，所有轴必须声明有限的 `range`；
  - `items[*]` 按字段级进行覆写：省略 `ref_id` 表示复用 `default.ref_id`，显式指定 `"ref_id": null` 表示将该格置空；省略 `transform` 表示沿用 `default.transform`；
  - 当某轴声明了 `range` 时，`items[*].index` 超出范围应判定为错误。
- **`periodic: true` 语义**：仅定义拓扑邻接关系与索引查询时的取模回绕行为，不隐式强制要求 $M_a^N = I$。

### Boolean Operations (CSG)

```json
{
  "type": "csg",
  "op": "union",
  "operands": [
    {
      "ref_id": "wall_1",
      "transform": [
        [1.0, 0.0, 0.0, 0.0],
        [0.0, 1.0, 0.0, 0.0],
        [0.0, 0.0, 1.0, 0.0],
        [0.0, 0.0, 0.0, 1.0]
      ]
    },
    {
      "ref_id": "opening_1"
    }
  ]
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"csg"` | 是 | — | 几何体类型标识 |
| `op` | `"union" \| "difference" \| "intersection"` | 是 | — | 布尔运算类型：并集、差集或交集 |
| `operands` | `object[]` | 是 | — | 参与布尔运算的操作数列表 |
| `operands[].ref_id` | `string` | 是 | — | 操作数引用的几何体 ID |
| `operands[].transform` | `number[D+1][D+1]` | 否 | — | 操作数局部变换矩阵 |

### Composite Curve (Path)

```json
{
  "type": "path",
  "segments": [
    {
      "ref_id": "seg_1",
      "reverse": false
    },
    {
      "ref_id": "arc_1",
      "reverse": false
    }
  ],
  "closed": true,
  "join_tol": 1e-6
}
```

| 字段 | 类型 | 必填 | 默认值 | 说明 |
| :--- | :--- | :---: | :--- | :--- |
| `type` | `"path"` | 是 | — | 几何体类型标识 |
| `segments` | `object[]` | 是 | — | 组成复合曲线的有序曲线段列表 |
| `segments[].ref_id` | `string` | 是 | — | 曲线段引用的几何体 ID |
| `segments[].reverse` | `boolean` | 是 | — | 是否反向遍历该曲线段 |
| `closed` | `boolean` | 是 | — | 复合曲线是否闭合 |
| `join_tol` | `number` | 否 | — | 首尾衔接容差（例如 `1e-6`） |
