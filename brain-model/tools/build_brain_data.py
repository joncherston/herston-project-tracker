#!/usr/bin/env python3
"""
Build data/brain-data.js for the interactive brain model.

Everything the page draws comes from open neuroimaging templates, downloaded
from TemplateFlow (https://www.templateflow.org) on first run and cached in
tools/.cache/ (not committed):

  * Cortex ........ FreeSurfer "fsaverage6" pial surface, with the
                    Desikan-Killiany gyral atlas and the Yeo 2011 7-network
                    atlas (FreeSurfer Software License).
  * Deep parts .... FreeSurfer "aseg" + brainstem segmentations of the
                    MNI152NLin2009cAsym template.
  * Small nuclei .. MASSP 2.0 atlas (Bazin, Alkemade, Miletic & Forstmann;
                    CC BY 4.0).
  * A few structures no open atlas labels (pituitary, pineal, mammillary
    bodies, locus coeruleus, olfactory bulbs) are drawn as simple shapes at
    their published coordinates and flagged "schematic".

Usage:   pip install nibabel numpy scipy scikit-image trimesh fast-simplification
         python3 tools/build_brain_data.py

Output coordinates are millimetres in MNI152 space, re-ordered for three.js:
X = right, Y = up (superior), Z = toward the back of the head (posterior).
"""
import base64
import json
import os
import sys
import urllib.request

import numpy as np
import nibabel as nib
from scipy import ndimage
from skimage import measure
import trimesh
import fast_simplification

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.environ.get("BRAIN_CACHE", os.path.join(HERE, ".cache"))
OUT = os.path.join(HERE, "..", "data", "brain-data.js")
TF = "https://templateflow.s3.amazonaws.com"
MNI = "tpl-MNI152NLin2009cAsym"

# FreeSurfer's published MNI305 -> MNI152 affine (fsaverage lives in MNI305).
M305_152 = np.array([
    [0.9975, -0.0073, 0.0176, -0.0429],
    [0.0146, 1.0009, -0.0024, 1.5496],
    [-0.0130, -0.0093, 0.9971, 1.1840],
    [0, 0, 0, 1.0],
])

QRANGE = 110.0  # positions are stored as uint16 over [-QRANGE, QRANGE] mm


def fetch(template, name):
    os.makedirs(CACHE, exist_ok=True)
    fn = f"{template}_{name}"
    path = os.path.join(CACHE, fn)
    if not os.path.exists(path):
        url = f"{TF}/{template}/{fn}"
        print("  downloading", url)
        urllib.request.urlretrieve(url, path)
    return path


def to_three(xyz):
    """MNI (x right, y anterior, z superior) -> three.js (X right, Y up, Z posterior)."""
    xyz = np.asarray(xyz, dtype=np.float64)
    return np.stack([xyz[..., 0], xyz[..., 2], -xyz[..., 1]], axis=-1)


class Blob:
    """Collects typed arrays into one binary buffer."""

    def __init__(self):
        self.parts = []
        self.size = 0

    def add(self, arr):
        arr = np.ascontiguousarray(arr)
        pad = (-self.size) % arr.dtype.itemsize if arr.dtype.itemsize > 1 else 0
        if pad:
            self.parts.append(b"\0" * pad)
            self.size += pad
        off = self.size
        b = arr.tobytes()
        self.parts.append(b)
        self.size += len(b)
        return [off, int(arr.size)]

    def bytes(self):
        return b"".join(self.parts)


def quant(v):
    q = np.round((np.asarray(v) + QRANGE) / (2 * QRANGE) * 65535.0)
    return np.clip(q, 0, 65535).astype(np.uint16)


def r3(v):
    return [round(float(x), 2) for x in v]


# --------------------------------------------------------------------------
# Cortex
# --------------------------------------------------------------------------
def boundary_polyline(verts, faces, labels, set_a, set_b, n=48):
    """Ordered polyline along the border between two sets of atlas labels."""
    la = np.isin(labels, list(set_a))
    lb = np.isin(labels, list(set_b))
    e = np.concatenate([faces[:, [0, 1]], faces[:, [1, 2]], faces[:, [2, 0]]])
    m = (la[e[:, 0]] & lb[e[:, 1]]) | (lb[e[:, 0]] & la[e[:, 1]])
    if m.sum() < 8:
        return None
    pts = verts[e[m]].mean(axis=1)
    return order_polyline(pts, n)


def order_polyline(pts, n=48):
    c = pts.mean(0)
    u, s, vt = np.linalg.svd(pts - c, full_matrices=False)
    t = (pts - c) @ vt[0]
    order = np.argsort(t)
    pts, t = pts[order], t[order]
    # bin along the principal axis and average -> smooth ordered line
    bins = np.linspace(t[0], t[-1], n + 1)
    out = []
    for i in range(n):
        sel = (t >= bins[i]) & (t <= bins[i + 1])
        if sel.any():
            out.append(pts[sel].mean(0))
    out = np.array(out)
    for _ in range(2):  # light smoothing, endpoints fixed
        out[1:-1] = 0.25 * out[:-2] + 0.5 * out[1:-1] + 0.25 * out[2:]
    return out


def build_cortex(blob):
    print("Cortex (fsaverage6 pial)")
    hemis = {}
    all_verts = {}
    for H, key in (("L", "lh"), ("R", "rh")):
        g = nib.load(fetch("tpl-fsaverage", f"hemi-{H}_den-41k_pial.surf.gii"))
        v = g.darrays[0].data.astype(np.float64)
        f = g.darrays[1].data.astype(np.int64)
        v = nib.affines.apply_affine(M305_152, v)
        lab_g = nib.load(fetch("tpl-fsaverage", f"hemi-{H}_den-41k_atlas-Desikan2006_seg-aparc_dseg.label.gii"))
        dk = lab_g.darrays[0].data.astype(np.int64)
        names = lab_g.labeltable.get_labels_as_dict()
        yeo = nib.load(fetch("tpl-fsaverage", f"hemi-{H}_den-41k_atlas-Yeo2011_seg-7n_dseg.label.gii")).darrays[0].data.astype(np.uint8)
        sulc = nib.load(fetch("tpl-fsaverage", f"hemi-{H}_den-41k_sulc.shape.gii")).darrays[0].data.astype(np.float64)

        # bright on the crowns of gyri, darker down in the sulci
        t = np.clip((sulc + 0.6) / 1.9, 0, 1)
        t = t * t * (3 - 2 * t)
        shade = np.round(255 * (1.0 - 0.52 * t)).astype(np.uint8)

        # merge the two non-cortex labels into one "medial wall" piece
        dk2 = dk.copy()
        dk2[dk == 4] = 0
        names[0] = "medialwall"
        # split two long gyri so their classic functional areas can be shown:
        # back of the superior temporal gyrus (Wernicke's area on the left) and
        # back of the superior frontal gyrus (supplementary motor / premotor).
        n2i0 = {n: i for i, n in names.items()}
        for base, y_cut in (("superiortemporal", -30.0), ("superiorfrontal", 8.0)):
            sel = dk == n2i0[base]
            back = sel & (v[:, 1] < y_cut)
            new_id = max(names) + 1
            names[new_id] = base + "-post"
            names[n2i0[base]] = base + "-ant"
            dk2[back] = new_id

        # each triangle goes to the label most of its corners carry
        fl = dk2[f]
        face_lab = np.where(fl[:, 1] == fl[:, 2], fl[:, 1], fl[:, 0])
        order = np.argsort(face_lab, kind="stable")
        f_sorted = f[order]
        fl_sorted = face_lab[order]

        tv = to_three(v)
        centre_h = tv.mean(0)
        regions = []
        for lab in np.unique(fl_sorted):
            idx = np.where(fl_sorted == lab)[0]
            vi = np.unique(f_sorted[idx])
            pts = tv[vi]
            c = pts.mean(0)
            # label anchor: a gyral-crown vertex close to the region centre
            cand = vi[sulc[vi] < np.percentile(sulc[vi], 35)]
            a = tv[cand[np.argmin(((tv[cand] - c) ** 2).sum(1))]]
            rad = float(np.sqrt(((pts - c) ** 2).sum(1).max()))
            regions.append({
                "name": names[int(lab)],
                "start": int(idx[0] * 3),
                "count": int(len(idx) * 3),
                "centroid": r3(c),
                "anchor": r3(a),
                "radius": round(rad, 2),
                "nverts": int(len(vi)),
            })

        # landmark lines along label borders
        lines = {}
        n2i = {n.replace("-ant", ""): i for i, n in names.items() if not n.endswith("-post")}
        S = lambda *ns: {n2i[n] for n in ns}
        specs = {
            "central-sulcus": (S("precentral"), S("postcentral")),
            "lateral-sulcus": (S("superiortemporal", "transversetemporal"),
                               S("insula", "supramarginal", "postcentral", "precentral", "parsopercularis")),
            "parieto-occipital-sulcus": (S("precuneus"), S("cuneus")),
            "cingulate-sulcus": (S("superiorfrontal", "paracentral"),
                                 S("caudalanteriorcingulate", "rostralanteriorcingulate", "posteriorcingulate")),
        }
        for lid, (a, b) in specs.items():
            pl = boundary_polyline(tv, f, dk, a, b)
            if pl is not None:
                lines[lid] = [r3(p) for p in pl]
        # calcarine sulcus: the deepest ribbon of the pericalcarine region
        pc = np.where(dk == n2i["pericalcarine"])[0]
        deep = pc[sulc[pc] > np.percentile(sulc[pc], 55)]
        lines["calcarine-sulcus"] = [r3(p) for p in order_polyline(tv[deep], 20)]

        hemis[key] = {
            "nverts": int(len(v)),
            "pos": blob.add(quant(tv)),
            "shade": blob.add(shade),
            "net": blob.add(yeo),
            "index": blob.add(f_sorted.astype(np.uint16)),
            "regions": regions,
            "lines": lines,
            "centre": r3(centre_h),
        }
        all_verts[key] = tv
        print(f"  {key}: {len(v)} vertices, {len(f)} triangles, {len(regions)} regions")

    # longitudinal fissure: the top midline arc between the two hemispheres
    both = np.concatenate([all_verts["lh"], all_verts["rh"]])
    near = both[np.abs(both[:, 0]) < 9]
    zs = np.linspace(near[:, 2].min() + 6, near[:, 2].max() - 6, 40)
    arc = []
    for z in zs:
        sel = near[np.abs(near[:, 2] - z) < 4]
        if len(sel):
            arc.append([0.0, float(np.percentile(sel[:, 1], 97)) + 0.5, float(z)])
    arc = np.array(arc)
    arc[1:-1, 1] = 0.25 * arc[:-2, 1] + 0.5 * arc[1:-1, 1] + 0.25 * arc[2:, 1]
    midline = {"longitudinal-fissure": [r3(p) for p in arc]}
    return hemis, midline, all_verts


# --------------------------------------------------------------------------
# Deep structures from label volumes
# --------------------------------------------------------------------------
def mask_to_mesh(mask, affine, faces_target, sigma=0.9, level=0.42, up=1, taubin=12):
    """Binary voxel mask -> smooth, decimated triangle mesh in MNI mm."""
    idx = np.argwhere(mask)
    lo = np.maximum(idx.min(0) - 5, 0)
    hi = np.minimum(idx.max(0) + 6, mask.shape)
    sub = mask[lo[0]:hi[0], lo[1]:hi[1], lo[2]:hi[2]].astype(np.float32)
    if up > 1:
        sub = ndimage.zoom(sub, up, order=1)
    sub = ndimage.gaussian_filter(sub, sigma * up)
    v, f, _, _ = measure.marching_cubes(sub, level=level)
    v = v / up + lo  # back to voxel indices of the full volume
    if up > 1:
        v -= (up - 1) / (2.0 * up)
    v = nib.affines.apply_affine(affine, v)
    m = trimesh.Trimesh(v, f, process=True)
    # keep the main body, drop specks
    parts = m.split(only_watertight=False)
    if len(parts) > 1:
        big = max(len(p.faces) for p in parts)
        keep = [p for p in parts if len(p.faces) >= 0.08 * big]
        m = trimesh.util.concatenate(keep)
    if len(m.faces) > faces_target:
        v2, f2 = fast_simplification.simplify(
            np.asarray(m.vertices, dtype=np.float32), np.asarray(m.faces, dtype=np.int32),
            target_count=int(faces_target), agg=4)
        m = trimesh.Trimesh(v2, f2, process=True)
    if taubin:
        trimesh.smoothing.filter_taubin(m, lamb=0.5, nu=-0.53, iterations=taubin)
    if m.volume < 0:
        m.invert()
    return np.asarray(m.vertices), np.asarray(m.faces)


def ellipsoid(centre, radii, sub=3):
    m = trimesh.creation.icosphere(subdivisions=sub, radius=1.0)
    return np.asarray(m.vertices) * np.asarray(radii) + np.asarray(centre), np.asarray(m.faces)


def tube(points, radius, sections=14):
    """Round tube along a polyline with rounded ends (MNI mm)."""
    pts = np.asarray(points, dtype=np.float64)
    radius = np.broadcast_to(np.asarray(radius, dtype=np.float64), (len(pts),))
    meshes = []
    for i in range(len(pts) - 1):
        seg = pts[i + 1] - pts[i]
        L = np.linalg.norm(seg)
        cyl = trimesh.creation.cylinder(radius=1.0, height=1.0, sections=sections)
        vv = np.asarray(cyl.vertices).copy()
        top = vv[:, 2] > 0
        vv[top, :2] *= radius[i + 1]
        vv[~top, :2] *= radius[i]
        vv[:, 2] *= L
        cyl = trimesh.Trimesh(vv, cyl.faces, process=False)
        T = trimesh.geometry.align_vectors([0, 0, 1], seg / L)
        T[:3, 3] = (pts[i] + pts[i + 1]) / 2
        cyl.apply_transform(T)
        meshes.append(cyl)
    for i in range(len(pts)):
        s = trimesh.creation.icosphere(subdivisions=2, radius=float(radius[i]))
        s.apply_translation(pts[i])
        meshes.append(s)
    # voxelise-free union: just concatenate (overlaps are hidden inside)
    m = trimesh.util.concatenate(meshes)
    return np.asarray(m.vertices), np.asarray(m.faces)


def build_deep(blob, cortex_verts):
    print("Deep structures")
    aseg_img = nib.load(fetch(MNI, "res-01_seg-aseg_dseg.nii.gz"))
    aseg = np.asarray(aseg_img.dataobj).astype(np.int32)
    A = aseg_img.affine
    bs = np.asarray(nib.load(fetch(MNI, "res-01_seg-brainstem_dseg.nii.gz")).dataobj).astype(np.int32)
    massp_img = nib.load(fetch(MNI, "res-01_atlas-MASSP20_dseg.nii.gz"))
    massp = np.asarray(massp_img.dataobj).astype(np.int32)
    assert np.allclose(massp_img.affine, A)

    # world coordinate grids, for box tests in mm
    ii, jj, kk = np.meshgrid(*[np.arange(n) for n in aseg.shape], indexing="ij")
    X = ii * A[0, 0] + A[0, 3]
    Y = jj * A[1, 1] + A[1, 3]
    Z = kk * A[2, 2] + A[2, 3]

    meshes = []

    def add(sid, side, v, f, source, schematic=False):
        tv = to_three(v)
        if len(tv) > 65535:
            raise RuntimeError(f"{sid} has too many vertices")
        c = tv.mean(0)
        meshes.append({
            "id": sid, "side": side, "source": source, "schematic": schematic,
            "nverts": int(len(tv)),
            "pos": blob.add(quant(tv)),
            "index": blob.add(np.asarray(f, dtype=np.uint16)),
            "centroid": r3(c),
            "min": r3(tv.min(0)), "max": r3(tv.max(0)),
        })
        print(f"  {sid:22s} {side:3s} {len(tv):6d} v {len(f):6d} f  {source}")

    def from_mask(sid, side, mask, faces, source, **kw):
        if mask.sum() == 0:
            raise RuntimeError(f"empty mask for {sid} {side}")
        v, f = mask_to_mesh(mask, A, faces, **kw)
        add(sid, side, v, f, source)

    def lab(vol, *labels):
        return np.isin(vol, labels)

    # --- paired structures from aseg ---------------------------------------
    paired = [
        # id, left label(s), right label(s), triangles
        ("thalamus", (10,), (49,), 3200),
        ("caudate", (11,), (50,), 3000),
        ("putamen", (12,), (51,), 2600),
        ("globus-pallidus", (13,), (52,), 1600),
        ("nucleus-accumbens", (26,), (58,), 900),
        ("hippocampus", (17,), (53,), 3400),
        ("amygdala", (18,), (54,), 1400),
        ("cerebellum", (7, 8), (46, 47), 15000),
    ]
    for sid, ll, rl, nf in paired:
        kw = dict(sigma=1.0) if sid == "cerebellum" else dict(sigma=0.8, up=2 if sid in ("nucleus-accumbens", "amygdala", "globus-pallidus") else 1)
        from_mask(sid, "L", lab(aseg, *ll), nf, "aseg", **kw)
        from_mask(sid, "R", lab(aseg, *rl), nf, "aseg", **kw)

    # --- ventricles ---------------------------------------------------------
    from_mask("ventricles", "L", lab(aseg, 4, 5), 4500, "aseg", sigma=0.7)
    from_mask("ventricles", "R", lab(aseg, 43, 44), 4500, "aseg", sigma=0.7)
    from_mask("ventricles", "M", lab(aseg, 14, 15), 3000, "aseg", sigma=0.7)

    # --- brainstem ----------------------------------------------------------
    from_mask("midbrain", "M", lab(bs, 173), 4500, "brainstem", sigma=1.0)
    from_mask("pons", "M", lab(bs, 174, 178), 6500, "brainstem", sigma=1.0)
    from_mask("medulla", "M", lab(bs, 175), 3500, "brainstem", sigma=1.0)

    # --- corpus callosum: the aseg mid-sagittal slab, widened sideways -------
    cc = lab(aseg, 251, 252, 253, 254, 255)
    prof = cc.any(axis=0)  # (y, z) profile
    cc_wide = np.zeros_like(cc)
    xs = X[:, 0, 0]
    for i, x in enumerate(xs):
        if abs(x) <= 9:
            cc_wide[i] = prof
    from_mask("corpus-callosum", "M", cc_wide, 5000, "aseg", sigma=1.0)

    # --- optic chiasm ---------------------------------------------------------
    from_mask("optic-chiasm", "M", lab(aseg, 85), 500, "aseg", sigma=0.7, up=2)

    # --- hypothalamus: the midline part of FreeSurfer's "ventral diencephalon",
    #     in front of the mammillary bodies, minus the nuclei MASSP names -------
    vdc = lab(aseg, 28, 60) | (lab(aseg, 14) & (Z < -4))
    hyp = vdc & (np.abs(X) <= 7.5) & (Y >= -11.5) & (Y <= 4) & (Z <= -3.5) & (massp == 0)
    hyp = ndimage.binary_closing(hyp, iterations=2)
    hyp = ndimage.binary_opening(hyp, iterations=1)
    from_mask("hypothalamus", "M", hyp, 1600, "aseg (ventral diencephalon)", sigma=1.7, up=2, level=0.36)
    hyp_idx = np.argwhere(hyp)
    hyp_xyz = nib.affines.apply_affine(A, hyp_idx)
    print("    hypothalamus extent", hyp_xyz.min(0), hyp_xyz.max(0))

    # --- MASSP nuclei ---------------------------------------------------------
    massp_pairs = [
        ("substantia-nigra", 5, 6, 1100),
        ("subthalamic-nucleus", 3, 4, 500),
        ("ventral-tegmental-area", 23, 24, 600),
        ("red-nucleus", 7, 8, 600),
        ("basal-forebrain", 56, 57, 500),
        ("superior-colliculus", 34, 35, 400),
        ("inferior-colliculus", 32, 33, 400),
        ("lateral-geniculate", 60, 61, 400),
        ("medial-geniculate", 62, 63, 300),
    ]
    for sid, l, r, nf in massp_pairs:
        from_mask(sid, "L", massp == l, nf, "MASSP", sigma=0.6, up=2)
        from_mask(sid, "R", massp == r, nf, "MASSP", sigma=0.6, up=2)
    from_mask("fornix", "M", massp == 25, 3500, "MASSP", sigma=0.55, up=2, level=0.35)
    from_mask("periaqueductal-gray", "M", lab(massp, 26, 27), 700, "MASSP", sigma=0.6, up=2)
    raphe = ndimage.binary_dilation(lab(massp, 58, 59), iterations=1)
    from_mask("raphe-nuclei", "M", raphe, 700, "MASSP", sigma=0.6, up=2)

    # --- schematic structures (no open atlas labels them) ---------------------
    # pituitary: hangs from the hypothalamus on its stalk, in front of the pons
    hyp_floor = hyp_xyz[hyp_xyz[:, 2] <= hyp_xyz[:, 2].min() + 2]
    stalk_top = np.array([0.0, float(np.median(hyp_floor[:, 1])) + 1.0, float(hyp_xyz[:, 2].min()) + 1.0])
    pit_c = stalk_top + np.array([0.0, 3.5, -11.5])
    v1, f1 = ellipsoid(pit_c, (6.2, 4.6, 3.6))
    v2, f2 = tube([stalk_top, stalk_top + [0, 1.2, -4.0], pit_c + [0, -0.5, 2.6]], [1.5, 1.1, 1.2])
    add("pituitary", "M", np.concatenate([v1, v2]), np.concatenate([f1, f2 + len(v1)]), "schematic", True)
    print("    pituitary centre", pit_c)

    # mammillary bodies: the two small bumps at the back of the hypothalamus
    mb_y = float(hyp_xyz[:, 1].min()) - 0.5
    for side, sx in (("L", -1), ("R", 1)):
        v, f = ellipsoid((sx * 2.7, mb_y, float(hyp_xyz[:, 2].min()) + 3.0), (2.4, 2.4, 2.4), sub=2)
        add("mammillary-bodies", side, v, f, "schematic", True)

    # pineal gland: behind the third ventricle, above the superior colliculi
    sc = nib.affines.apply_affine(A, np.argwhere(lab(massp, 34, 35)))
    pineal_c = (0.0, float(sc[:, 1].mean()) + 3.5, float(sc[:, 2].max()) + 4.0)
    v, f = ellipsoid(pineal_c, (2.8, 3.8, 2.6), sub=2)
    add("pineal", "M", v, f, "schematic", True)

    # locus coeruleus: thin column in the upper back of the pons (Keren et al. 2009)
    for side, sx in (("L", -1), ("R", 1)):
        v, f = tube([(sx * 4.2, -35.5, -19.0), (sx * 5.6, -37.0, -25.0), (sx * 6.6, -38.5, -31.0)], 1.25, sections=10)
        add("locus-coeruleus", side, v, f, "schematic", True)

    # reticular formation: a column of nuclei running up the core of the brainstem
    for side, sx in (("L", -1), ("R", 1)):
        path = [(sx * 5.5, -26, -8), (sx * 7, -31, -20), (sx * 7, -33.5, -32),
                (sx * 6, -37, -44), (sx * 4.5, -41, -56), (sx * 3.5, -43, -66)]
        v, f = tube(path, [2.2, 2.6, 2.6, 2.4, 2.1, 1.8], sections=10)
        add("reticular-formation", side, v, f, "schematic", True)

    # olfactory bulb and tract: under the frontal lobe, hugging the cortex
    cort = np.concatenate([cortex_verts["lh"], cortex_verts["rh"]])
    cm = np.stack([cort[:, 0], -cort[:, 2], cort[:, 1]], axis=1)  # back to MNI

    def under_cortex(x, y):
        sel = cm[(np.abs(cm[:, 0] - x) < 5) & (np.abs(cm[:, 1] - y) < 5) & (cm[:, 2] < 0)]
        return float(np.percentile(sel[:, 2], 4)) - 1.6

    for side, sx in (("L", -1), ("R", 1)):
        ys = [40, 34, 26, 18, 10, 4]
        xs_ = [9.0, 9.5, 10.5, 11.5, 12.5, 13.5]
        path = [(sx * x, y, under_cortex(sx * x, y)) for x, y in zip(xs_, ys)]
        v, f = tube(path, [2.6, 2.3, 1.2, 1.1, 1.1, 1.2], sections=10)
        add("olfactory-bulb", side, v, f, "schematic", True)

    return meshes


def main():
    blob = Blob()
    hemis, midline, cortex_verts = build_cortex(blob)
    deep = build_deep(blob, cortex_verts)
    meta = {
        "version": 1,
        "units": "mm, MNI152 space; X right, Y up, Z posterior",
        "qrange": QRANGE,
        "cortex": hemis,
        "lines": midline,
        "deep": deep,
    }
    raw = blob.bytes()
    b64 = base64.b64encode(raw).decode("ascii")
    with open(OUT, "w") as fh:
        fh.write("/* Generated by tools/build_brain_data.py - do not edit by hand.\n"
                 "   Brain geometry derived from FreeSurfer fsaverage, the MNI152NLin2009cAsym\n"
                 "   template segmentations and the MASSP 2.0 atlas. See ../licenses/. */\n")
        fh.write("window.BRAIN_DATA = {\nmeta: ")
        fh.write(json.dumps(meta, separators=(",", ":")))
        fh.write(",\nb64: \"")
        fh.write(b64)
        fh.write("\"\n};\n")
    tris = sum(h["index"][1] for h in hemis.values()) // 3 + sum(m["index"][1] for m in deep) // 3
    print(f"Wrote {os.path.relpath(OUT)}: {len(raw) / 1e6:.2f} MB binary, "
          f"{os.path.getsize(OUT) / 1e6:.2f} MB file, {tris} triangles")


if __name__ == "__main__":
    sys.exit(main())
