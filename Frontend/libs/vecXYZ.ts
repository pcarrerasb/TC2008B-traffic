export interface VecXYZ {
    x: number;
    y: number;
    z: number;
}

export interface ObjectTransforms {
    t: VecXYZ;
    rr: VecXYZ;
    rd: VecXYZ;
    s: VecXYZ;
    s_all: number;
}
