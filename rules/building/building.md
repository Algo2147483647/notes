# Building

[TOC]

建筑的本质是对空间的分割.

```json
{
  "geometries": { 
    "geometry_id_1": {} // 几何形状, 参考 geometric_objects.md
  },

  "materials": {
  }
}
```


## Sapce Elements

```
"sapce_elements": {
    "e_id_1": {
    	"type": "", 
    	"position": {}, // 相对参考系原点位置
        "geometry": {}, // 既可内联也可写 geometry_id 引用
        "in": ["e_id_0", "e_id_1"]  属于哪个更大的空间内
    }
}
```

in 为有向无环图结构。
type 不限制集合范围, 可参考,
- site
- building
- storey : 对建筑空间的纵向分割.
- room 或某种功能区域
- special 特殊区域

## Physics Elements

物理空间是建筑的实体, 附属于多个空间元素. 实际渲染 = Building - Opening + Filling (内嵌迭代)

```json
"physics_elements": {
	"e_id_1": {
        "type": , // 
    	"position": {}, // 相对参考系原点位置
        "geometry": {}, // 既可内联也可写 geometry_id 引用
        "related_spaces": [
            {"id": "sapce_elements_id", "value": ""}
        ]
	}
}
```

### Building

type 不限制集合范围, 可参考,
Wall, Beam, Column, Slab, Roof, Stair, Ramp, Window, Door, Covering

### Opening

```json
{
  "type": "opening",
  "position": {},
  "geometry": {},
  "related_spaces": [
    {"id": "sapce_elements_id", "value": ""}
  ],
  "related_building": [
    {"id": "building_elements_id", "value": ""}
  ]
}
```

“洞口”专用元素。它本身是物理上存在的“空洞”, “挖除体”，用来在墙上开洞，再通过 Rel Fills Element 让门或窗填入其中。

### Transport

垂直或水平运输设备，如电梯、自动扶梯、传送带等。

## Accessory Elements

推荐不放在建筑主图文件, 而是另起文件单独记录.

### Distribution

不属于建筑主体结构，而是构成建筑**服务系统**的元件，覆盖暖通风管、给排水管道、电气强弱电和控制。风机、水泵, 传感器、控制器, 阀门、开关, 风口、灯具、出进水口.

### Furnishing

可移动或可拆卸的室内陈设，如家具、系统家具等。它们通常不属于建筑主体结构，但在模型交付中作为独立对象存在。