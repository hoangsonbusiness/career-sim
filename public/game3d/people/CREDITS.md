# Nhân vật và quần áo

MakeHuman CC0 1.0 qua [HumanityOS](https://github.com/Shaostoul/Humanity/tree/main/assets/models/characters/makehuman). Đã đối chiếu SHA-256 đầu vào với SOURCE.md và LOOK-SOURCE.md. Bản gốc của cô Minh và các chất liệu coat, boots, pony, normal, ao từ bản độc lập lớp 11A2 (MakeHuman female_elegantsuit01, shoes03, ponytail01).

Tái lập bằng Node, Three.js, sharp và gltfpack 1.3. Đưa teacher.gltf, teacher.bin từ mẫu cùng makehuman_{male,female}.{gltf,bin,base.bin} vào cùng thư mục. Từ garments lấy .bin và _diffuse.png của các bộ male_casualsuit01, male_casualsuit03, male_elegantsuit01, male_worksuit01, female_casualsuit01, short04, short01, bob01, shoes04, shoes05 và _ao.png khi có. Chạy `node scripts/build-actors.mjs <thư mục> [gltfpack]`. Chỉ phân phối hình học và chất liệu đã ghép. Phụ kiện và chuyển động do game dựng.
