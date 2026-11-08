# Bộ pilot nội thất — CREDITS & cách tái lập

Bộ 10 model nội thất cho nghề giáo viên THPT (SPEC-036, bước B2 của ADR-009).
Asset **do dự án tự dựng**, không dùng asset bên thứ ba → CC0, xem `License.txt`.

## Môi trường dựng (ghim)

| Thành phần | Giá trị |
|---|---|
| Blender | `Blender 4.5.15 LTS (hash 5afeabba6097 built 2026-10-22)` |
| Add-on xuất | `glTF 2.0 format` v4.5.51 (đi kèm Blender) |
| SHA-256 tarball Blender | `0d2b8bb2efe97e6c8eb57de6b7322f8800e1984e3125b60decca5f6771e4773e` |
| gltfpack | `gltfpack 1.3` (release `v1.3` của `zeux/meshoptimizer`, MIT) |
| Cờ nén | `gltfpack -cc -kn` (meshopt + lượng tử hoá, giữ tên node) |
| Ngày dựng | 2026-11-08 |

## Tái lập

```bash
npm run assets:pilot          # dựng lại 10 model (cần Blender + gltfpack)
npm run assets:pilot -- --check   # chỉ kiểm ngân sách trên file đã commit
```

Script dựng: `scripts/blender/build-pilot-assets.py` — chạy với `--factory-startup`, không ngẫu nhiên,
mỗi model đúng một material màu phẳng nên ra đúng 1 primitive, không texture.

## Danh sách model

| Model | Tam giác | Byte (sau nén) |
|---|---|---|
| bin | 120 | 2 916 |
| cabinet | 60 | 2 424 |
| board | 72 | 2 568 |
| chair | 72 | 2 620 |
| desk | 72 | 2 604 |
| plant | 208 | 3 828 |
| podium | 36 | 2 280 |
| rug | 12 | 1 992 |
| table | 148 | 3 180 |
| bookcase | 108 | 2 932 |

Tổng 27 344 byte cho 10 model. Ngân sách SPEC-036 R-1: ≤ 61 440 byte và ≤ 5 000 tam giác mỗi file.
