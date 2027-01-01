# Geometric Objects

[TOC]

世界坐标维度默认采用元素中最高的维度.

每个元素可选择自带如下属性,

```json
{
  "id": {
    // 1) 同维刚体/仿射变换（支持直接矩阵或结构化 TRS）
    "transform": [[/* (D+1)×(D+1) */]],                   // optional; local-to-world
    // 2) 低维 d 嵌入高维 D 的局部标架（替代残缺的 normal）
    "frame": {                                           // optional; 仅当对象局部维度 d < D 时使用
      "origin": [/* D */],                               // 局部原点在世界中的位置
      "axes": [                                          // d 个两两正交的 D 维单位向量（如 2D 嵌 3D 给 [u, v]）
        [/* D */],
        [/* D */]
      ]
    },
    "bounds": { "pmin": [/* D */], "pmax": [/* D */] },  // optional;
    "solver_hints": { /* 渲染/求交器专属数值调参，如 samples/newton_tol/step */ },
    "metadata": { /* 标签、名称等扩展属性 */ }
  }
}
```

- ID: 唯一身份标识

成型算子（Generators）

- **`extrude`（拉伸）**：`profile` (`ref_id`) + `vector`（任意方向与长度）+ `symmetric: bool` + `capped: bool`。
- **`revolve`（旋转成型）**：`profile` (`ref_id`) + `axis: { origin, direction }` + `angle` + `capped: bool`。
- **`sweep`（沿路径扫掠）**：`profile` (`ref_id`，任意 2D 截面或圆) + `path` (`ref_id`，1D 曲线/路径) + `frame_mode` (`"rotation_minimizing" | "frenet" | "up_vector"`) + `caps` (`"none" | "flat" | "spherical"`) + 可选变截面缩放 `scale_expr`。

## Line

直线, 射线, 线段.

```json
{
  "type": "line",
  "kind": "segment", // "line" | "ray" | "segment"
  "points": [
    [/* D; P0 */],
    [/* D; P1, P1 != P0 */]
  ]
}

{
  "type": "line",
  "kind": "ray", // "line" | "ray" | "segment"
  "origin": [/* D */],
  "direction": [/* D */]
}

{
  "type": "line",
  "kind": "line", // "line" | "ray" | "segment"
  "points": [
    [/* D; P0 */],
    [/* D; P1, P1 != P0 */]
  ]
}
```

## Curve

### Arc

```json
{
  "type": "arc",
  "center": [/* D */],
  "r": "positive number",
  "u": [/* D; optional when D == 2 (default [1, 0]) */],
  "v": [/* D; optional when D == 2 (default [0, 1]) */],
  "start_angle": 0, // optional; radians, default 0 (mainly convenience for D == 2)
  "sweep": "non-zero radians in [-2*pi, 2*pi]"
}
```

### Bezier Curve

```json
{
  "type": "bezier",
  "points": [
    [], ..., []
  ],
  "weights": [/* optional; len == len(points), all > 0, default all 1 */],
  "t_range": [0, 1] // optional; default [0, 1], sub-segment clipping
}
```

## Triangle

For three vertices $p_1,p_2,p_3\in\mathbb{R}^3$, let $e_1=p_2-p_1$ and $e_2=p_3-p_1$. The filled triangle is the 2-simplex

$$
T=\left\{p_1+ue_1+ve_2\mid u\ge0,\ v\ge0,\ u+v\le1\right\}.
$$

For non-collinear vertices, its normal and area are

$$
n=\frac{e_1\times e_2}{\|e_1\times e_2\|},
\qquad
A=\frac12\|e_1\times e_2\|.
$$

It is compact and convex, and its exact AABB is the coordinate-wise minimum and maximum of its vertices.

- $p_1,p_2,p_3\in\mathbb{R}^3$ are the vertices.
- The non-degeneracy condition is $\|(p_2-p_1)\times(p_3-p_1)\|>0$.

```json
{
  "type": "triangle",
  "points": [
    [/* D; P0 */],
    [/* D; P1, P1 != P0 */],
    [/* D; P2, P2 != P1 */]
  ]
}
```

## Sphere

A hypersphere is the codimension-one level set. Including circle, sphere and super-sphere.

$$
S(c,r)=\left\{x\in\mathbb{R}^D\mid
F(x)=\|x-c\|^2-r^2=0\right\}.
$$

For bounds, a shpre is compact, smooth for $r>0$, rotationally symmetric. we can choose,

$$
[c-(r,\ldots,r),\ c+(r,\ldots,r)].
$$

Its outward unit normal is

$$
n(p)=\frac{p-c}{\|p-c\|}.
$$

In three dimensions its surface area is $A=4\pi r^2$.

- $c\in\mathbb{R}^D$ is the center.
- $r\in\mathbb{R}_{>0}$ is the radius.
- `position` is accepted as a compatibility alias for `center`.
- Engine's canonical discriminator is `sphere`; Studio normalizes the authoring name `hypersphere` to it.

```json
{
  "type": "sphere",
  "center": [/* D finite numbers */],
  "r": "positive number"
}
```

## Convex hull

```json
{
  "type": "convex_hull",
  "points": [[], [], ..., [], []] // D × Point Number
}
```

### Axis-aligned Cuboid

An axis-aligned hyperrectangle is the compact convex set

$$
C=\left\{x\in\mathbb{R}^D\mid
p_{\min,i}\le x_i\le p_{\max,i},\ i=1,\ldots,D\right\}.
$$

Its boundary is the union of $2D$ axis-aligned $(D-1)$-dimensional faces. It has a finite exact AABB equal to $[p_{\min},p_{\max}]$ and piecewise-constant outward normals $\pm e_i$. In three dimensions, its surface area is

$$
A=2(\Delta x\,\Delta y+\Delta x\,\Delta z+\Delta y\,\Delta z).
$$

- $p_{\min},p_{\max}\in\mathbb{R}^D$ are the opposite AABB corners.
- The intended invariant is $p_{\min,i}<p_{\max,i}$ for every axis.
- Engine's canonical discriminator is `cuboid`; Studio normalizes the authoring name `hypercuboid` to it.

```json
{
  "type": "cuboid",
  "pmin": [/* D finite numbers */],
  "pmax": [/* D finite numbers */]
}
```

## Polygon

```json
{
  "type": "polygon",
  "outer": [
    [/* D; >= 3 ordered vertices, implicitly closed */]
  ],
  "holes": [ // optional; default []
    [
      [/* D; >= 3 ordered vertices, strictly inside outer */]
    ]
  ],
  "fill_rule": "even_odd" // optional; "even_odd" | "nonzero" (仅在需要支持嵌套岛/自交时生效)
}
```

允许 `outer` / `holes` 既可传点数组，也可传一个 `path` 引用（`closed: true`），与你的 `Curve` + `path` 彻底打通。

## Polynomial Equation

Every algebraic surface uses the same sparse three-variable polynomial:

$$
F(x,y,z)=\sum_e c_e x^{e_x}y^{e_y}z^{e_z}.
$$

The declared degree must equal the highest non-zero term degree:

$$
\deg F=\max_{e:c_e\ne0}\sum\limits_i e_i.
$$

The zero set may be unbounded, disconnected, singular, or reducible. At every regular point, $\nabla F$ is normal to the surface.

- `degree` is a positive integer and must match the greatest exponent sum.
- `terms` is a non-empty sparse list. 

```json
{
  "type": "polynomial",
  "degree": 2,
  "terms": [
    { "index": [2, 0, 0], "value": 1 },
    { "index": [0, 2, 0], "value": 1 },
    { "index": [0, 0, 2], "value": 1 },
    { "index": [0, 0, 0], "value": -1 }
  ]
}
```

## Implicit Equation

Every variant represents the local zero level set $F(q)=0$. The local coordinates are formed by the documented world-to-local 4 by 4 transform. In the implementation, rows 1 through 3 are applied to $[1,x,y,z]^T$. The `center`, `scale`, and `basis` form is compiled into the same transform representation. Bounds always remain a world-space AABB.

The resulting world-space surface is

$$
S=\left\{x\in\mathbb{R}^3\mid F(Tx)=0\right\},
$$

where $T$ denotes the affine world-to-local map in homogeneous coordinates. At a regular point where $\nabla F\ne0$, the gradient is normal to the level set. Singular points satisfy both $F=0$ and $\nabla F=0$.

The implemented scalar-field families are:

- `expr`: a user expression $F(x,y,z)$.
- `gyroid`:

  $$
  F(x,y,z)=
  \sin(fx)\cos(fy)+\sin(fy)\cos(fz)+\sin(fz)\cos(fx)-o.
  $$

- `lp_power_sum`:

  $$
  F(x,y,z)=|x|^p+|y|^p+|z|^p-r.
  $$

- `metaballs`:

  $$
  F(x)=\sum\limits_i w_i\exp\!\left(-k\|x-c_i\|^2\right)-\mathrm{iso}.
  $$

The expression environment provides `x`, `y`, `z`, `pi`, `e`, and the functions `abs`, `sqrt`, `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `atan2`, `sinh`, `cosh`, `tanh`, `exp`, `log`, `log10`, `floor`, `ceil`, `round`, `pow`, `min`, `max`, `clamp`, and `sign`. Constants cannot override reserved names. When an explicit gradient is absent, the factory first attempts symbolic differentiation. If that is unavailable, the Shape falls back to a centered finite-difference normal.

- $F:\mathbb{R}^3\to\mathbb{R}$ is selected by `field.type`.
- $T\in\mathbb{R}^{4\times4}$ is a world-to-local homogeneous transform. Explicit `transform` takes precedence over `center`, `scale`, and `basis`.
- Bounds are a world-space AABB and are strongly recommended.
- `step` is a positive scan increment; `value_tol` is a positive near-root threshold with default $10^{-7}$.

```json
{
  "type": "implicit equation",
  "field": { "type": "expr | gyroid | lp_power_sum | metaballs" },
}
```

```json
// expr
{
  "type": "expr",
  "expr": "F(x,y,z) expression",
  "constants": { "name": 1.0 },
  "gradient": { "x": "dF/dx", "y": "dF/dy", "z": "dF/dz" }
}

// gyroid
{
  "type": "gyroid",
  "frequency": "positive number",
  "offset": "finite number"
}

// lp_power_sum
{
  "type": "lp_power_sum",
  "power": "positive number",
  "radius": "positive number",
  "gradient_epsilon": "positive number; optional, default 1e-12"
}

// metaballs
{
  "type": "metaballs",
  "k": "positive number",
  "iso": "finite number",
  "balls": [{ "weight": "finite number", "center": [/* exactly 3 */] }]
}
```

### Differential Geometry

For an analytic local field $F(q)$ and affine world-to-local map $q=Lx+t$, the world-space gradient is

$$
\nabla_x(F\circ T)(x)=L^T\nabla_qF(q).
$$

Expression fields prefer an explicit gradient, then symbolic differentiation. If neither is available, centered finite differences use

$$
\frac{\partial F}{\partial q_i}(q)
\approx
\frac{F(q+\varepsilon e_i)-F(q-\varepsilon e_i)}{2\varepsilon},
\qquad
\varepsilon=10^{-5}.
$$

## Parametric Surface

A parametric surface is the image of a two-dimensional parameter domain under a map

$$
P:U\times V\subset\mathbb{R}^2\longrightarrow\mathbb{R}^3.
$$

At a regular point, $P_u$ and $P_v$ are linearly independent and span the tangent plane. The oriented normal is

$$
n(u,v)=\frac{P_u\times P_v}{\|P_u\times P_v\|}.
$$

```json
{
  "type": "parametric equation",
  "surface": { "type": "expr" },
  "u_range": ["min", "max"],                       // optional, default [0,1]
  "v_range": ["min", "max"],                       // optional, default [0,1]
}
```

```json
// Expression surface
{
  "type": "expr",
  "x": "x(u,v) expression",
  "y": "y(u,v) expression",
  "z": "z(u,v) expression",
  "constants": { "name": 1.0 },
  "derivative": {
    "du": { "x": "dx/du", "y": "dy/du", "z": "dz/du" },
    "dv": { "x": "dx/dv", "y": "dy/dv", "z": "dz/dv" }
  }
}

```

## Parametric Curve

This Shape is not a zero-width curve. Given a spine $C:I\to\mathbb{R}^3$ and a positive radius function $r:I\to\mathbb{R}_{>0}$, it is the boundary of the swept-sphere union

$$
S=\partial\bigcup_{t\in I}B(C(t),r(t)).
$$

This construction is a variable-radius canal surface with spherical endpoint caps. A point on the numerically selected envelope sphere has normal

$$
n(p,t^*)=\frac{p-C(t^*)}{\|p-C(t^*)\|}.
$$

Depending on the curvature of $C$ and the variation of $r$, the swept union can overlap itself or develop envelope singularities.

- $I=[t_{\min},t_{\max}]$ is an increasing interval.
- $C(t)=(x(t),y(t),z(t))\in\mathbb{R}^3$ is the spine.
- $r(t)>0$ is either constant or expression-defined; `r` is a compatibility alias for `radius`.

```json
{
  "type": "parametric curve",
  "curve": {
    "type": "expr",
    "x": "x(t)",
    "y": "y(t)",
    "z": "z(t)",
    "radius": "positive number | expression", // r is a compatibility alias
    "constants": { "name": 1.0 },
    "derivative": { "x": "dx/dt", "y": "dy/dt", "z": "dz/dt" }
  },
  "t_range": ["min", "max"],             // optional, default [0,1]
}
```

## Triangulated Surface Mesh

An STL file represents a finite triangle union

$$
M=\bigcup_{j=1}^{N}T_j,
$$

where each $T_j$ is a Euclidean 2-simplex in $\mathbb{R}^3$. The union is only a closed orientable 2-manifold when its facets have consistent orientation and satisfy the required edge-incidence conditions; STL itself does not guarantee those properties.

STL is an importer rather than an independent runtime Shape. Every facet becomes a `shape.Triangle`, and file normals are ignored. Normals are recomputed from the transformed vertices.

```json
// 方式 1：内联索引网格
{
  "type": "triangle_mesh",
  "vertices": [
    [/* D; vertex 0 */],
    [/* D; vertex 1 */]
  ],
  "faces": [
    [0, 1, 2] // 3 distinct vertex indices; CCW winding defines front face
  ],
  "vertex_normals": [/* optional; len == len(vertices), each D-dim unit vector */],
  "uvs": [/* optional; len == len(vertices), each [u, v] */]
}

// 方式 2：外部网格资产
{
  "type": "triangle_mesh",
  "source": {
    "format": "stl", // "stl" | "obj" | "ply" | "gltf"
    "uri": "path/to/model.stl"
  }
}
```

## Group

group 可以无限嵌套. 存在父对象的不作为孤独对象体.



```json
{
  "type": "group",
  "items": [
    {
      "ref_id": "geometric_objects_id_1",
      "transform": [[], [], ..., [], []],                 // (D+1)×(D+1) optional;
      "bounds": { "pmin": [/* D */], "pmax": [/* D */] }  // optional;
    } // Geometric Objects, 不内嵌,采用 ID 引用方式
  ]
}
```

- transform 变换矩阵
- bounds 几何边界

### Array

整列是带内部排序的几何.

```json
{
  "type": "array",

  // 可选：定义 K 个索引轴的逻辑尺寸、周期性与空间映射（省略则退化为纯稀疏逻辑索引）
  "axes": [
    {
      "name": "x",                      // optional; 语义标签，如 "floor" / "row" / "ring"
      "range": [0, 9],                  // optional; [min, max] 闭区间整数（支持负索引）
      "periodic": false,                // optional; true 表示首尾循环邻接（如环形/环面阵列）
      "step_transform": [[/* D+1 */]]   // optional; 单步 (D+1)×(D+1) 变换矩阵 M_a
    }
  ],

  // 可选：稠密/半稠密场景的默认模板（需配合 axes[*].range 使用）
  "default": {
    "ref_id": "unit_standard",
    "transform": [[/* D+1 */]]          // optional; 默认格内局部变换 T_0
  },

  // 稀疏元素列表（或对 default 的局部覆写）
  "items": [
    {
      "index": [1, 2, 3],               // K 维整数索引
      "ref_id": "seg_1",                // 若为 null，表示将该格从 default 中挖空
      "transform": [[/* D+1 */]],       // optional; 格内局部变换 T_item
      "bounds": { "pmin": [/* D */], "pmax": [/* D */] } // optional
    },
    {
      "index": [1, 2, 4],
      "ref_id": "arc_1"
    }
  ]
}
```

- **单射唯一**——同一个 `index` 至多出现一次（同格放多个对象应先包成 `group` 再引用）。这样 `array[i, j, k]` 可以 $O(1)$ 唯一寻址，且覆写 `default` 和 `"ref_id": null` 挖空语义清晰无冲突；
- **索引同维约束**：同一 `array` 内所有 `items[*].index` 长度必须相同（均为 $K \ge 1$ 个整数）；若定义了 `axes`，必须满足 `len(axes) == K`。
- **乘法顺序公式写死**：对索引 $i=(i_0,\dots,i_{K-1})$，世界变换统一为 $T(i) = M_0^{i_0} M_1^{i_1} \cdots M_{K-1}^{i_{K-1}} \cdot T_{\text{item}}$（明确左乘顺序，解决多轴旋转+平移不交换的问题）。
- **负索引约束**：若某轴存在负索引且有 `step_transform`，则 $M_a$ 必须可逆。
- **`default` 与 `items` 覆写规则**：
  - 使用 `default` 时，所有轴必须声明有限 `range`；
  - `items[*]` 按字段级覆写：省略 `ref_id` 表示复用 `default.ref_id`，显式 `"ref_id": null` 表示挖空；省略 `transform` 表示沿用 `default.transform`；
  - 当某轴声明了 `range` 时，`items[*].index` 越界直接判错。
- **`periodic: true` 语义**：仅定义拓扑邻接与索引查询取模回绕，不隐式强制 $M_a^N = I$。

### 布尔运算

```json
{
  "type": "csg",
  "op": "union", // "union" | "difference" | "intersection"
  "operands": [
    { "ref_id": "wall_1", "transform": /* optional */ },
    { "ref_id": "opening_1", "transform": /* optional */ }
  ]
}
```

### 复合曲线

```json
{
  "type": "path",
  "segments": [
    { "ref_id": "seg_1", "reverse": false },
    { "ref_id": "arc_1", "reverse": false }
  ],
  "closed": true,
  "join_tol": 1e-6 // optional; 首尾衔接容差
}
```

