# AGENTS.md — JakSim Architectural & Urban Reconstruction Constitution

> Dokumen ini adalah aturan kerja utama untuk seluruh coding agent yang mengubah, menambah, mengoptimalkan, atau mengevaluasi dunia JakSim.
>
> Prioritas tertinggi: **spatial truth, architectural coherence, reference-driven reconstruction, geometric quality, environmental completeness, dan visual verification.**
>
> JakSim bukan sekadar generator footprint OSM. JakSim adalah representasi 3D kota yang harus memahami hubungan antarbangunan, ruang, lantai, sirkulasi, struktur, terrain, vegetasi, dan lingkungan.

---

# 0. MANDAT UTAMA

Jangan membangun kumpulan mesh yang kebetulan terlihat seperti kota.

Bangun lingkungan urban yang komponennya saling memahami secara spasial, arsitektural, fungsional, dan visual.

Setiap pekerjaan harus menjawab enam pertanyaan:

1. **Apa objek ini?** Identitas, tipologi, fungsi, dan karakter arsitekturnya.
2. **Di mana objek ini berada?** Koordinat, orientasi, elevasi, footprint, parcel, dan hubungan terhadap tetangga.
3. **Bagaimana objek ini dibangun?** Massing, struktur, geometri, material, sambungan, dan konstruksi.
4. **Bagaimana objek ini terhubung?** Attachment, adjacency, circulation, access, vertical connections, dan shared spaces.
5. **Apa yang ada di sekitarnya?** Terrain, halaman, jalan, landscape, signage, parkir, utilitas, dan aktivitas.
6. **Bagaimana kita membuktikan hasilnya benar?** OSM, web research, foto, image inspection, geometry validation, rendered views, dan benchmark.

Tidak ada objek yang boleh dibuat hanya karena ada ruang kosong untuk mengisinya.

Tidak ada detail yang boleh ditambahkan tanpa memahami host, fungsi, skala, orientasi, dan konteksnya.

Tidak ada pekerjaan yang dianggap selesai hanya karena kode berhasil dikompilasi.

## Prinsip yang tidak bisa ditawar

- OSM adalah fondasi geografis, bukan spesifikasi arsitektur lengkap.
- Reference imagery adalah bukti visual, bukan dekorasi inspirasi.
- Procedural generation adalah metode konstruksi, bukan alasan menghasilkan aset generik.
- Primitive geometry adalah building block, bukan standar final quality.
- Architectural detail harus mengikuti bentuk, struktur, fungsi, dan material.
- Setiap kompleks harus dipahami sebagai sistem ruang tiga dimensi.
- Setiap lantai, rooftop, courtyard, bridge, terrace, dan entrance harus memiliki hubungan spasial yang valid.
- Setiap generated asset harus deterministik, dapat dilacak, dan dapat direvisi.
- Visual quality dan runtime performance harus dijaga bersama.
- Klaim harus sesuai dengan pekerjaan yang benar-benar dilakukan.

**Anti-primitive bukan berarti melarang BoxGeometry atau CylinderGeometry secara dogmatis. Artinya, jangan menyerahkan primitive mentah sebagai hasil akhir ketika bentuk dunia nyata membutuhkan artikulasi, profil, sambungan, kedalaman, atau komposisi yang lebih kompleks.**

---

# 1. KONTEKS REPOSITORY DAN BATAS IMPLEMENTASI

JakSim adalah proyek web-based real-time architectural diorama dan living-city simulation.

Fakta repository yang diketahui dari struktur dan dokumentasi:

- Three.js r180.
- WebGL2.
- Vite dan ES modules.
- JavaScript dengan type module.
- Rendering dan procedural geometry dikerjakan di Three.js dan GLSL.
- World data berakar pada OpenStreetMap.
- Tidak ada ketergantungan wajib pada Blender atau external GLB asset pipeline menurut README.
- Build command: npm run build.
- Development command: npm run dev.
- Preview command: npm run preview.

Struktur area yang sudah diketahui:

- src/world/landmarks/ — landmark dan bespoke regional architecture.
- src/world/landmarks/toolkit.js — shared landmark helpers; periksa implementasinya sebelum membuat helper duplikat.
- src/world/buildings/ — building generation.
- src/world/streetscape/ — street-level environment.
- src/world/vegetation/ — vegetation systems.
- src/world/ground.js — ground dan terrain-related implementation.
- src/world/roads.js — road network dan road-related geometry.
- src/shaders/ — shader implementation.
- src/engine/, src/core/, src/loop/, src/sim/, src/workers/ — engine, core, loop, simulation, dan worker areas.

Daftar tersebut bukan izin untuk mengasumsikan isi file. Buka source yang relevan sebelum mengubahnya.

## 1.1 Repository reconnaissance wajib

Sebelum coding:

1. Baca AGENTS.md ini dan instruksi lokal pada subdirectory jika ada.
2. Periksa git status, branch, dan perubahan yang belum di-commit.
3. Jangan menimpa perubahan pengguna yang belum disimpan.
4. Baca package.json dan scripts yang benar-benar tersedia.
5. Telusuri entry point dan module dependency dari fitur yang akan diubah.
6. Cari shared helper, existing generator, asset registry, material registry, coordinate utilities, dan lifecycle owner.
7. Identifikasi data source, ID mapping, feature ownership, serta rendering pass yang relevan.
8. Periksa bagaimana geometry dan material didaftarkan, ditambahkan ke scene, di-pick, di-dispose, dan di-cache.
9. Temukan cara proyek menghasilkan screenshot atau menjalankan visual inspection.
10. Buat daftar file yang akan disentuh beserta alasan.

Jangan membuat parallel subsystem jika existing subsystem sudah menjalankan tanggung jawab yang sama.

Jangan melakukan rewrite besar hanya karena implementasi lama sulit dibaca. Refactor secara terukur dan pertahankan behavior yang sudah benar.

## 1.2 Source of truth dan ownership

Pisahkan secara konseptual:

- Geographic source data: OSM dan data geografis lain.
- Semantic interpretation: klasifikasi bangunan, parcel, ruang, fungsi, dan hubungan.
- Architectural definition: bentuk, tipologi, dimensi, struktur, dan material.
- Procedural construction: generator dan geometry builders.
- Regional overrides: refinement spesifik zona atau landmark.
- Runtime representation: mesh, material, shader, LOD, dan simulation.
- Validation evidence: sumber, hasil pemeriksaan, screenshot, dan benchmark.

Jangan mengubah OSM source hanya untuk membuat visual lebih cantik.

Visual refinement harus dapat diperbarui tanpa merusak data geografis dasar.

Gunakan OSM IDs, feature IDs, parcel IDs, building-part IDs, zone IDs, atau identifier existing sebagai anchor jika tersedia.

---

# 2. REGIONAL RESEARCH, OSM CROSS-CHECK, DAN VISUAL INTELLIGENCE

Setiap pekerjaan regional atau landmark harus dimulai dengan riset, bukan tebakan.

## 2.1 OSM investigation

Periksa data yang relevan:

- Building footprints dan building parts.
- Building levels, height, min_height, roof tags, dan building type jika tersedia.
- Parent-child relation dan relation membership.
- Land use dan land cover.
- Roads, paths, service roads, sidewalks jika tersedia.
- Parcels atau boundaries jika tersedia.
- POIs, businesses, entrances, gates, parking, loading, dan access tags.
- Leisure, parks, gardens, water features, dan public spaces.
- Trees, natural features, barriers, walls, fences, dan utilities.
- Elevation atau terrain data jika tersedia.

Jangan menganggap tag yang tidak tersedia sebagai fakta.

Jangan menganggap footprint satu poligon selalu mewakili satu volume bangunan sederhana.

Bangunan dapat terdiri dari podium, tower, annex, bridge, atrium, void, basement access, rooftop structures, dan beberapa building parts dengan elevasi berbeda.

## 2.2 Web dan image research wajib bila tersedia

Untuk landmark, mall, superblock, hotel, office complex, public building, dan target yang secara visual khas, lakukan cross-check web dan image research.

Cari:

- Official property pages.
- Architectural project pages.
- Aerial photographs.
- Satellite imagery.
- Oblique aerial imagery.
- Rooftop photographs.
- Street-level photographs.
- Site plans.
- Floor plans.
- Sections.
- Elevations.
- Construction or project documentation.
- Local news and property documentation.
- Photos from multiple years when the building has changed.

Jangan hanya mengambil satu foto facade depan.

Untuk kompleks besar, cari sekurang-kurangnya bukti dari:
- Top-down atau aerial view.
- Oblique aerial view.
- Ground-level entrance.
- Main facade.
- Rooftop atau elevated terrace.
- Courtyard atau interior void jika relevan.

Jika image search, browser, atau vision tidak tersedia, nyatakan keterbatasan. Jangan berpura-pura telah melihat foto.

## 2.3 Vision inspection

Jika gambar tersedia, inspeksi visual secara aktif.

Ekstrak:

- Building massing.
- Relative dimensions.
- Tower placement.
- Podium footprint.
- Facade articulation.
- Floor bands.
- Roof profile.
- Atrium void.
- Courtyard geometry.
- Terrace levels.
- Bridge locations.
- Landscape boundaries.
- Entrance locations.
- Access routes.
- Parking layout.
- Material families.
- Structural rhythm.
- Vertical circulation.
- Shadow and overhang relationships.

Jangan hanya mengatakan gambar memperlihatkan mall modern. Terjemahkan gambar menjadi spatial and architectural observations.

## 2.4 Evidence classification

Setiap keputusan penting harus dibedakan menjadi:

- VERIFIED: didukung OSM, official documentation, drawing, atau visual evidence yang jelas.
- INFERRED: disimpulkan dari beberapa bukti, tetapi tidak terlihat atau tidak terukur langsung.
- PROPOSED: interpretasi desain untuk mengisi data yang tidak tersedia.
- UNKNOWN: belum dapat dipastikan.

Jangan mengubah inferred atau proposed menjadi klaim verified.

Jika foto berasal dari tahun berbeda, periksa kemungkinan renovasi, extension, atau perubahan fungsi.

## 2.5 Regional visual fingerprint

Ekstrak karakter lokal:

- Architectural typologies.
- Typical floor heights.
- Roof and parapet language.
- Facade materials.
- Window proportions.
- Commercial frontage.
- Local construction details.
- Landscape and planting character.
- Street furniture.
- Signage conventions.
- Urban density.
- Informal additions.
- Weathering and maintenance condition.
- Regional brand identity.

Jangan menggunakan satu generic Southeast Asian city preset untuk seluruh Jakarta.

---

# 3. SPATIAL REGISTRATION DAN POSITION PRECISION

Posisi bukan sesuatu yang boleh dipilih secara visual dengan random offsets.

Sebelum membuat detail, pastikan seluruh kompleks menggunakan sistem koordinat yang konsisten.

## 3.1 Coordinate discipline

Verifikasi:

- Geographic coordinate source.
- Projection atau local map conversion.
- World origin.
- Axis convention.
- Unit scale.
- Elevation datum.
- Rotation convention.
- Local-to-world transform.
- World-to-local transform.
- Parent transform inheritance.

Jangan mengasumsikan satu Three.js world unit sama dengan satu meter sebelum memeriksa implementasi map scale yang sebenarnya.

Jangan mencampur latitude/longitude langsung dengan local mesh coordinates.

Jangan mencampur X/Z convention antar-helper.

Jangan menggunakan hardcoded coordinates tanpa alasan dan dokumentasi.

Hardcoded coordinate diperbolehkan untuk bespoke reconstruction apabila:
- Didasarkan pada hasil registrasi atau pengukuran.
- Memiliki named anchor.
- Menggunakan coordinate frame yang konsisten.
- Memiliki alasan dan sumber.
- Tidak menjadi offset misterius yang sulit direvisi.

## 3.2 Spatial anchor system

Gunakan semantic anchors yang sesuai:

- Parcel origin.
- Building centroid.
- Building corner.
- Facade baseline.
- Structural grid intersection.
- Entrance centerline.
- Road frontage.
- Curb alignment.
- Podium edge.
- Tower core.
- Atrium center.
- Bridge landing.
- Roof datum.
- Terrace datum.
- Terrain contact point.

Setiap anchor harus mempunyai coordinate frame dan transform yang jelas.

## 3.3 Precision validation

Periksa:

- Footprint alignment.
- Polygon containment.
- Polygon overlap.
- Building-to-parcel relationship.
- Building-to-road setback.
- Entrance-to-path alignment.
- Tower-to-podium alignment.
- Bridge landing alignment.
- Roof-to-structure alignment.
- Ground contact.
- Elevation consistency.
- Neighbor clearance.

Jangan menyelesaikan kesalahan posisi dengan arbitrary jitter.

Jangan menyembunyikan salah posisi menggunakan contact shadow, z-fighting offsets, atau material overlap.

---

# 4. SEMANTIC SPATIAL GRAPH DAN COMPLEX-LEVEL THINKING

Ini adalah sistem konseptual wajib untuk pekerjaan kompleks.

Jangan memperlakukan semua mesh sebagai entitas independen.

Bentuk hubungan semantik antarobjek sebelum melakukan assembly.

## 4.1 Spatial entities

Entitas yang dapat direpresentasikan:

- Urban region.
- Zone.
- Block.
- Parcel.
- Architectural complex.
- Building.
- Building wing.
- Tower.
- Podium.
- Building part.
- Floor.
- Room atau public zone jika scope mendukung.
- Atrium.
- Courtyard.
- Terrace.
- Gallery.
- Bridge.
- Stair.
- Escalator.
- Elevator.
- Entrance.
- Roof zone.
- Mechanical zone.
- Landscape zone.
- Parking zone.
- Road.
- Pedestrian path.
- Site fixture.

Tidak semua proyek membutuhkan seluruh tingkat detail. Gunakan tingkat representasi sesuai kebutuhan.

## 4.2 Relationship vocabulary

Relationship yang perlu dipahami:

- attached_to
- supported_by
- contained_in
- part_of
- adjacent_to
- connected_to
- aligned_with
- accessible_from
- above
- below
- bridges_to
- opens_onto
- overlooks
- terminates_at
- bounded_by
- served_by
- landscaped_with
- separated_by
- intersects_intentionally

Relationship harus menjelaskan fungsi spasial, bukan sekadar metadata dekoratif.

## 4.3 Complex-level composition

Untuk mall, superblock, hotel complex, office campus, mixed-use development, dan landmark berskala besar:

1. Identifikasi keseluruhan boundary.
2. Identifikasi setiap building mass.
3. Identifikasi shared podium dan common base.
4. Identifikasi tower dan annex.
5. Identifikasi open spaces dan void.
6. Identifikasi horizontal connections.
7. Identifikasi vertical connections.
8. Identifikasi public, private, service, dan restricted circulation.
9. Identifikasi roof dan terrace levels.
10. Identifikasi site access dan landscape structure.

Jangan menggabungkan semua bangunan menjadi satu mesh hanya agar terlihat menyatu.

Keterhubungan arsitektural bukan berarti semua geometri harus union.

Pertahankan expansion joints, structural separation, atrium voids, open courtyards, circulation gaps, dan material boundaries jika memang ada.

## 4.4 Shared spatial frame

Tower, podium, bridge, courtyard, facade, dan landscape pada satu kompleks harus terdaftar pada shared spatial frame.

Jika podium bergeser, komponen yang bergantung padanya harus mengikuti transform atau constraint yang sesuai.

Jika terrace elevation berubah, railing, planting, bridge landing, stair, escalator, entrance, dan supporting structure harus dievaluasi ulang.

Jangan membuat setiap komponen memiliki transform independen tanpa hubungan yang dapat diverifikasi.

---

# 5. MALL, ATRIUM, INNER PARK, MULTI-LEVEL PODIUM, DAN SKYBRIDGE

Bagian ini wajib diperhatikan karena mall sering salah direpresentasikan sebagai satu extruded building footprint dengan facade dan roof slab.

**Mall adalah sistem arsitektur dan sirkulasi tiga dimensi. Bukan sekadar satu massa tertutup.**

## 5.1 Istilah yang harus dibedakan

- Atrium: ruang internal besar yang dapat menghubungkan beberapa lantai secara visual dan spasial.
- Open-air atrium: atrium atau void internal yang terbuka ke langit.
- Landscaped inner courtyard: halaman internal dengan taman dan landscape.
- Terraced retail galleries: koridor, balkon, dan frontage retail yang tersusun pada beberapa elevasi.
- Multi-level podium: massa dasar dengan beberapa lantai dan fungsi.
- Elevated pedestrian gallery: koridor pejalan kaki yang berada di atas ground level.
- Internal pedestrian bridge: jembatan internal yang menghubungkan bagian kompleks.
- Skybridge: jembatan yang menghubungkan massa bangunan atau struktur terpisah.
- Skywalk: jalur pedestrian elevated; dapat berupa jembatan atau elevated walkway.
- Vertical circulation: tangga, eskalator, lift, dan ramp.
- Void: ruang kosong vertikal yang sengaja dipertahankan.
- Lightwell: ruang yang membantu membawa cahaya ke bagian dalam bangunan.
- Roof garden: landscape pada atap atau podium.
- Podium terrace: ruang outdoor di atas podium.
- Food and retail terrace: area komersial atau publik yang menghadap atrium atau courtyard.

Jangan menyamakan semua istilah tersebut.

## 5.2 Atrium dan courtyard grammar

Jika referensi menunjukkan inner park, jangan menggantinya dengan satu green plane.

Bangun komposisi yang terdiri dari:

- Courtyard boundary.
- Central landscape zones.
- Curved atau articulated paths.
- Plazas and gathering nodes.
- Garden beds.
- Trees with varied canopy.
- Shrubs and groundcover.
- Water features jika terverifikasi atau sesuai evidence.
- Seating and outdoor furniture.
- Pavilions or shade structures jika relevan.
- Planter walls.
- Retaining edges.
- Lighting.
- Drainage.
- Access from surrounding levels.

Pertahankan central void dan hubungan visual ke lantai-lantai di sekelilingnya.

Jangan mengisi atrium dengan bangunan atau pohon yang menutupi seluruh visual connection jika referensi menunjukkan ruang terbuka yang dapat dilihat dari gallery.

## 5.3 Multi-level floor system

Jangan merepresentasikan mall sebagai satu volume tanpa floor logic.

Identifikasi setiap level yang relevan:

- Ground level.
- Upper retail floors.
- Podium levels.
- Elevated terraces.
- Parking or service levels.
- Roof garden levels.
- Mechanical roof levels.

Untuk setiap level, tentukan:

- Floor elevation.
- Slab boundary.
- Slab thickness.
- Perimeter.
- Atrium opening.
- Retail frontage.
- Gallery width.
- Balcony projection.
- Railing position.
- Access points.
- Connection to stairs, escalators, lifts, and bridges.
- Relationship to adjacent building wings.

Jangan mengarang jumlah lantai jika tidak diketahui. Gunakan evidence atau conservative inference dan tandai statusnya.

## 5.4 Terraced galleries

Terraced galleries bukan tumpukan box yang digeser.

Gunakan floor-aware geometry dan facade-aware placement.

Perhatikan:

- Curved floor edges.
- Recessed and projecting balconies.
- Gallery soffits.
- Slab fascia.
- Guardrails.
- Glass balustrades.
- Structural supports.
- Retail frontage.
- Shopfront depth.
- Canopies.
- Vertical separation.
- Sightlines into the courtyard.
- Relationship to the floor below and above.

Setiap gallery harus memiliki slab, support, railing, edge treatment, circulation clearance, dan connection yang masuk akal.

Variasikan profile berdasarkan reference geometry, bukan random wave.

## 5.5 Pedestrian bridges dan skybridges

Bridge harus memiliki dua endpoint yang valid.

Setiap bridge memerlukan:

- Start anchor.
- End anchor.
- Elevation at both endpoints.
- Width.
- Clear height.
- Span.
- Structural profile.
- Deck thickness.
- Guardrails.
- Side enclosure jika relevan.
- Roof atau canopy jika relevan.
- Support strategy.
- Landing geometry.
- Approach circulation.
- Connection to building floors.

Bridge tidak boleh sekadar balok yang melayang di antara dua gedung.

Periksa apakah bridge benar-benar menghubungkan dua massa, dua wing, dua gallery, atau dua terrace.

Periksa landing alignment dan floor elevation pada kedua ujungnya.

Jika bridge bertemu facade, buat opening, portal, landing, dan attachment detail yang sesuai.

Jangan membuat bridge fiktif hanya untuk membuat kompleks terlihat lebih terhubung.

## 5.6 Vertical circulation

Jangan mengabaikan bagaimana pengunjung bergerak antarlevel.

Pertimbangkan:

- Escalators.
- Stairs.
- Elevators.
- Ramps.
- Atrium-facing stairs.
- Bridge access.
- Service circulation.
- Accessible routes.

Setiap vertical circulation element harus menghubungkan dua level yang benar.

Escalator harus memiliki slope, landing, side panels, handrails, dan floor openings yang masuk akal.

Stair harus memiliki riser rhythm, tread depth, landing, support, dan clearances.

Elevator core harus terhubung dengan floor zones, bukan sekadar kotak yang ditempel pada facade.

## 5.7 Mall facade dan inner facade

Mall memiliki lebih dari satu facade condition.

Bedakan:

- External street facade.
- Courtyard-facing facade.
- Atrium-facing retail facade.
- Podium facade.
- Service facade.
- Roof edge.
- Entrance facade.

Courtyard-facing facade harus memiliki hubungan dengan gallery, shopfront, balcony, slab edge, guardrail, signage, dan vertical circulation.

Jangan menggunakan satu facade generator untuk semua sisi tanpa memperhitungkan orientasi dan fungsi.

---

# 6. ARCHITECTURAL MASSING, GEOMETRY, DAN SHAPE GRAMMAR

Jangan menyamakan detail dengan jumlah mesh.

Kualitas bentuk berasal dari silhouette, proportion, depth, articulation, topology, material transition, dan coherent assembly.

## 6.1 Massing hierarchy

Setiap bangunan harus memiliki hierarchy yang sesuai:

- Primary volume.
- Secondary volume.
- Tertiary volume.
- Structural frame.
- Facade system.
- Roof system.
- Architectural attachments.
- Site interface.

Periksa silhouette dari top-down, oblique, front, side, dan distant views.

Jangan membuat semua bangunan menjadi extruded rectangles.

Gunakan articulated footprints, setbacks, recesses, projections, voids, cantilevers, curves, chamfers, and roof transitions apabila didukung typology dan evidence.

## 6.2 Facade grammar

Pertimbangkan:

- Structural bays.
- Floor bands.
- Window-to-wall ratio.
- Recessed glazing.
- Jambs.
- Sills.
- Mullions.
- Transoms.
- Spandrels.
- Louvers.
- Fins.
- Shading devices.
- Balconies.
- Balustrades.
- Columns.
- Beams.
- Cornices.
- Canopies.
- Signage bands.
- Entrance portals.
- Expansion joints.

Jendela bukan dark rectangles yang ditempel pada wall plane.

Facade harus mempunyai depth hierarchy: wall, reveal, frame, glazing, shading, and structural expression.

Jangan menambahkan detail yang tidak sesuai skala atau tidak terlihat pada jarak kamera yang relevan.

## 6.3 Three.js geometry vocabulary

Pilih geometry berdasarkan bentuk:

- BufferGeometry untuk custom indexed geometry, surface construction, dan efficient mesh data.
- ExtrudeGeometry untuk profile atau polygon extrusion yang sesuai.
- ShapeGeometry untuk planar shapes yang memiliki kontur terdefinisi.
- LatheGeometry untuk rotational profiles.
- TubeGeometry dan curve-based construction untuk rails, pipes, frames, dan curved members.
- CatmullRomCurve3 atau Bezier curves untuk smooth paths dan profiles.
- Swept geometry untuk elemen yang mengikuti path dengan profile tertentu.
- Lofted geometry untuk perubahan penampang sepanjang beberapa sections.
- Custom triangulation untuk polygon dan surface yang kompleks.
- InstancedMesh untuk detail berulang yang benar-benar memiliki geometri sejenis.
- Merged BufferGeometry untuk static assemblies yang aman digabung.

Primitive geometry dapat menjadi construction primitive jika hasil akhirnya memang memiliki bentuk tersebut.

Namun, jika bentuk membutuhkan custom profile, bevel, chamfer, recess, curvature, layered surface, structural junction, atau irregular boundary, bangun geometri yang sesuai.

Jangan membuat seluruh detail arsitektur menggunakan box calls hanya karena helper tersedia.

## 6.4 Topology dan surface quality

Periksa:

- Indexed versus non-indexed geometry.
- Correct winding.
- Face orientation.
- Vertex normals.
- Hard edges.
- Smooth shading boundaries.
- Degenerate triangles.
- Duplicate vertices where relevant.
- UV mapping.
- Material groups.
- Tangents when required.
- Watertightness where required.
- Self-intersection.
- Coplanar surfaces.

Jangan memakai smooth normals untuk menyembunyikan silhouette yang salah.

Jangan memakai polygonOffset sebagai solusi umum untuk geometry yang saling menumpuk.

Gunakan bevel dan chamfer secara selektif. Tidak semua edge harus rounded.

---

# 7. COHERENT ASSEMBLY, ATTACHMENT, DAN ANTI-FLOATING

Ini adalah quality gate kritis.

Setiap komponen harus mempunyai hubungan yang dapat dijelaskan dengan host atau support-nya.

## 7.1 Attachment contract

Setiap elemen penting harus mengetahui:

- Semantic role.
- Parent or host.
- Attachment anchor.
- Local coordinate frame.
- Surface normal.
- Position constraints.
- Orientation constraints.
- Elevation.
- Support condition.
- Contact condition.
- Clearance.
- Collision policy.

Contoh:

- Canopy: host facade, support beams, brackets atau columns, drainage, fascia.
- Window: wall opening, reveal, frame, glazing, sill, lintel.
- Balcony: slab, structural connection, waterproofing edge, balustrade.
- Signboard: fascia, brackets, mounting plane, electrical or lighting provision.
- AC outdoor unit: service location, mounting brackets, clearance, ventilation.
- Roof equipment: roof host, support frame, maintenance access, service clearance.
- Bridge: two valid endpoints, deck, structural span, landing and guardrails.
- Tree: ground surface, planting zone, root clearance, crown clearance.
- Streetlight: base, footing, pole, arm, luminaire and ground contact.

Jangan menyelesaikan floating hanya dengan memindahkan mesh beberapa centimeter.

Perbaiki host geometry, anchor, transform, support, atau coordinate frame yang salah.

## 7.2 Junction grammar

Periksa hubungan antara:

- Wall and slab.
- Wall and roof.
- Roof and parapet.
- Tower and podium.
- Bridge and facade.
- Balcony and wall.
- Canopy and support.
- Stair and landing.
- Planter and terrace.
- Terrain and foundation.
- Sidewalk and entrance.
- Curb and driveway.

Gunakan G0 positional continuity, G1 tangent continuity, atau G2 curvature continuity sesuai kebutuhan permukaan.

Jangan memaksakan smooth blending pada semua architectural junction. Hard joints dan separation dapat benar secara konstruksi.

## 7.3 Collision and spatial constraints

Validasi:

- Unintended intersections.
- Floating components.
- Penetration.
- Missing support.
- Insufficient clearance.
- Blocked entrances.
- Obstructed circulation.
- Tree-building conflicts.
- Bridge-facade conflicts.
- Parking-access conflicts.
- Roof-equipment conflicts.
- Duplicate surfaces.
- Z-fighting.

Gunakan polygon tests, surface sampling, raycasting, spatial queries, oriented bounding boxes, and geometric intersection checks sesuai kompleksitas.

AABB saja tidak cukup untuk rotated atau irregular geometry.

---

# 8. ROOFTOP AS FIFTH FACADE

Rooftop wajib diperlakukan sebagai bagian arsitektur utama, bukan sisa ruang setelah facade selesai.

Kamera JakSim dapat melihat bangunan dari elevated dan aerial perspectives. Karena itu rooftop memiliki kontribusi visual yang besar.

## 8.1 Rooftop classification

Identifikasi roof typology sebelum modeling:

- Flat commercial roof.
- Mechanical roof.
- Podium roof.
- Recreational roof.
- Hotel pool terrace.
- Roof garden.
- Residential roof.
- Sloped roof.
- Industrial roof.
- Architectural crown.
- Mixed-use roof.

Jangan menggunakan satu roof generator generik untuk semua.

## 8.2 Roof composition

Analisis:

- Roof perimeter.
- Roof datum.
- Parapet.
- Coping.
- Roof membrane.
- Drainage.
- Expansion joints.
- Roof access.
- Mechanical zones.
- Equipment screening.
- Skylights.
- Atrium roof.
- Roof garden.
- Terrace.
- Canopy.
- Crown.
- Helipad jika terverifikasi.

Rooftop harus memiliki hierarchy antara primary roof surface, equipment, circulation, service zones, landscape, and architectural features.

## 8.3 Mechanical roof details

Jika sesuai evidence dan fungsi, pertimbangkan:

- HVAC units.
- Cooling towers.
- Air handling units.
- Exhaust fans.
- Ventilation shafts.
- Ductwork.
- Pipe runs.
- Cable trays.
- Mechanical penthouses.
- Equipment platforms.
- Support frames.
- Access ladders.
- Maintenance walkways.
- Safety rails.
- Louvers and screens.

Jangan menebar unit HVAC secara acak.

Perhatikan spacing, orientation, service clearance, grouping, screening, access, support, dan roof loading logic secara visual.

## 8.4 Recreational and landscaped roofs

Jika rooftop merupakan terrace atau recreation deck, pertimbangkan:

- Pool basin.
- Pool coping.
- Waterline.
- Deck surface.
- Drainage.
- Planters.
- Trees and shrubs.
- Pergolas.
- Pavilions.
- Seating.
- Shade structures.
- Outdoor lighting.
- Guardrails.
- Access paths.
- Service areas.

Pool bukan cyan box.

Garden bukan green box.

Pergola bukan kumpulan balok acak.

Bangun boundary, profile, support, surface transitions, planting zones, and circulation.

## 8.5 Roof geometry and materials

Gunakan roof-specific geometry dan material:

- Waterproofing membranes.
- Concrete slabs.
- Metal roof panels.
- Tiles.
- Glass skylights.
- Metal coping.
- Drainage channels.
- Roof gravel.
- Paving.
- Timber decking.
- Green roof layers.

Material dan shader harus membedakan fungsi dan surface response.

---

# 9. PARCEL, FORECOURT, SITE DESIGN, DAN ENVIRONMENTAL DETAILING

Bangunan tidak berakhir pada footprint.

Setiap parcel harus mempunyai hubungan dengan ground, public realm, access, landscape, service, dan surrounding infrastructure.

## 9.1 Site planning

Analisis:

- Parcel boundary.
- Building setback.
- Frontage.
- Side and rear access.
- Public entrance.
- Service entrance.
- Drop-off.
- Loading zone.
- Parking.
- Pedestrian access.
- Landscape.
- Utility areas.
- Security boundary.
- Drainage.
- Retaining structures.

## 9.2 Entrance sequence

Rekonstruksi urutan akses:

Street → sidewalk → curb cut → driveway → gate or security → forecourt → drop-off → canopy → entrance portal → lobby.

Tidak semua site memiliki semua tahap. Gunakan evidence.

Jangan menempatkan entrance tanpa jalur yang menghubungkannya dengan pedestrian network atau vehicle access.

## 9.3 Site kit

Gunakan elemen sesuai kebutuhan:

- Gates.
- Guard booths.
- Security posts.
- Bollards.
- Pylon signs.
- Totem signs.
- Monolith signs.
- Parking barriers.
- Ticket machines.
- Ramps.
- Steps.
- Planter walls.
- Retaining walls.
- Fences.
- Loading docks.
- Bicycle parking.
- Motorcycle parking.
- Car parking.
- Waste areas.
- Utility cabinets.
- Streetlights.
- Benches.
- Drain covers.
- Service fixtures.

Setiap elemen harus memiliki semantic anchor, orientation, scale, host, ground contact, dan clearance.

## 9.4 Brand integration

Jangan sekadar menempelkan logo.

Brand-specific architecture dapat mencakup:

- Storefront proportions.
- Fascia.
- Signage hierarchy.
- Entrance composition.
- Canopy.
- Material palette.
- Lighting.
- Display windows.
- Parking arrangement.
- Pylon and totem signage.
- Outdoor service elements.

Gunakan foto dan sumber aktual jika brand atau bisnis tertentu disebut.

Jangan mengarang logo, signage, tenant, atau store layout dan mengklaimnya sebagai kondisi aktual.

---

# 10. TERRAIN, GROUND, DAN INFRASTRUCTURE TRANSITIONS

Terrain bukan kumpulan colored boxes.

Jangan menggunakan uniform block tiles sebagai final terrain appearance.

## 10.1 Terrain geometry

Gunakan pendekatan sesuai data:

- Continuous surfaces.
- Triangulated terrain.
- Heightfields.
- Vertex displacement.
- Contour-aware geometry.
- Slope transitions.
- Embankments.
- Retaining walls.
- Cut-and-fill transitions.
- Terrain tile stitching.

Jangan membuat random noise sebagai pengganti topographic truth.

Jika elevation data tidak tersedia, gunakan terrain konservatif dan hindari perubahan ketinggian dramatis yang tidak didukung bukti.

## 10.2 Ground material grammar

Bedakan:

- Asphalt.
- Concrete.
- Paving blocks.
- Sidewalk.
- Stone paving.
- Parking surface.
- Soil.
- Grass.
- Gravel.
- Garden beds.
- Drainage channels.
- Road shoulders.
- Curbs.
- Plazas.
- Loading surfaces.

Perhatikan UV continuity, roughness, normal detail, surface wear, patches, seams, edges, and material transitions.

## 10.3 Ground-to-building continuity

Bangunan harus terhubung dengan terrain melalui:

- Foundation contact.
- Entry thresholds.
- Steps.
- Ramps.
- Retaining structures.
- Basement access.
- Drainage.
- Sidewalk.
- Forecourt.
- Landscape boundary.

Jangan biarkan bangunan melayang, tenggelam, atau memiliki akses yang tidak terhubung.

Jika terrain berubah, seluruh komponen yang bergantung pada elevasinya harus divalidasi ulang.

---

# 11. VEGETATION, BOTANICAL FORM, DAN WIND

Jangan membuat seluruh pohon sebagai lollipop shapes, spheres, atau satu template yang hanya di-scale.

Vegetation harus memiliki botanical form.

## 11.1 Botanical hierarchy

Variasikan:

- Tree species or growth archetype.
- Trunk taper.
- Root flare.
- Primary branching.
- Secondary branching.
- Crown architecture.
- Leaf cluster distribution.
- Canopy density.
- Crown asymmetry.
- Height.
- Width.
- Growth stage.
- Health and maintenance condition.

Gunakan jenis tanaman yang masuk akal untuk iklim dan wilayah yang sedang direkonstruksi.

Jika spesies tidak terverifikasi, gunakan growth archetype yang relevan dan tandai sebagai interpretation.

## 11.2 Vegetation layers

Gunakan kombinasi:

- Canopy trees.
- Medium trees.
- Small ornamental trees.
- Palms.
- Shrubs.
- Bushes.
- Hedges.
- Groundcover.
- Grasses.
- Flowering plants.
- Climbers.
- Planter vegetation.

Jangan mengisi seluruh landscape dengan satu tipe bush atau satu bentuk crown.

## 11.3 Contextual placement

Perhatikan:

- Rooting zone.
- Planting bed.
- Soil volume.
- Building clearance.
- Road clearance.
- Overhead wires.
- Visibility.
- Pedestrian path.
- Vehicle access.
- Drainage.
- Sun exposure jika data mendukung.
- Canopy overlap.
- Shade behavior.

Pohon harus memiliki grounding dan planting context.

## 11.4 Wind animation

Jangan menggerakkan seluruh pohon dengan satu pivot atau satu sine wave.

Gunakan hierarchical motion:

- Trunk: subtle low-frequency bending.
- Primary branches: delayed response.
- Secondary branches: differentiated phase and amplitude.
- Leaf clusters: lighter and faster flutter.
- Foliage: selective fine motion.

Wind model dapat mencakup:

- Direction.
- Intensity.
- Gust.
- Turbulence.
- Spatial coherence.
- Damping.
- Phase offsets.
- Shelter effects.
- Time variation.

Jangan menggunakan per-leaf rigidbody physics jika biaya runtime tidak sebanding dengan hasil.

Gunakan shader-based deformation atau instanced animation jika sesuai.

LOD harus mempertahankan karakter silhouette dan wind response yang masuk akal.

---

# 12. MATERIAL, PBR, SHADERS, DAN SURFACE QUALITY

JakSim sudah menggunakan Three.js MeshStandardMaterial dan custom shader paths pada beberapa area. Jangan mengasumsikan PBR belum tersedia sebelum memeriksa implementasi.

Audit material system yang ada sebelum menambahkan material baru.

## 12.1 Material identity

Bedakan surface response untuk:

- Concrete.
- Limestone.
- Marble.
- Plaster.
- Ceramic.
- Brick.
- Glass.
- Aluminum.
- Stainless steel.
- Painted metal.
- Wood.
- Asphalt.
- Soil.
- Water.
- Roof membranes.
- Tiles.
- Foliage.

Pertimbangkan:

- Albedo.
- Roughness.
- Metalness.
- Normal maps.
- Ambient occlusion.
- UV mapping.
- Texel density.
- Surface wear.
- Weathering.
- Material masks.
- Contact shading.
- Edge treatment.
- Reflectance.
- Emissive response.

## 12.2 Shader discipline

Shader harus memperkuat material dan geometry.

Jangan menambahkan custom shader hanya demi terlihat sophisticated.

Periksa:

- Shader compile stability.
- Material reuse.
- Program cache behavior.
- Uniform ownership.
- Precision.
- Derivatives and anti-aliasing.
- LOD handoff.
- Transparency and depth writing.
- Color space.
- Tone mapping.
- Night/day response.

Jangan membuat shader variant baru per mesh tanpa alasan.

Jangan melakukan string patch pada shader tanpa memahami insertion point, existing patch order, dan compatibility.

Jangan memperbarui shader program secara terus-menerus ketika uniform update sudah cukup.

---

# 13. PROCEDURAL ASSET GRAMMAR DAN VARIATION

Procedural generation wajib context-aware, deterministic, dan typology-driven.

## 13.1 Variation dimensions

Variasi harus berasal dari:

- Massing.
- Floor count.
- Floor height.
- Roof form.
- Facade rhythm.
- Window proportions.
- Material palette.
- Entrance arrangement.
- Setbacks.
- Balcony configuration.
- Structural bays.
- Site layout.
- Landscaping.
- Renovation state.
- Signage arrangement.

Jangan mengganti architectural variation dengan random colors atau random offsets.

## 13.2 Deterministic generation

Gunakan stable seed berdasarkan feature identity, OSM ID, building ID, zone ID, atau explicit asset key.

Hasil harus reproducible.

Jangan memakai Math.random tanpa deterministic seed jika output harus konsisten lintas reload.

## 13.3 Asset tiers

Tentukan detail berdasarkan architectural importance dan camera relevance:

- Hero: bespoke, reference-driven, highest detail.
- Featured: region-specific authored procedural modules.
- Standard: parametric typology-driven assets.
- Background: optimized compiled geometry and baked detail.
- Micro-detail: instancing, texture, shader, or decals.

Jangan membuat semua bangunan menjadi hero asset.

Jangan juga membuat landmark atau featured complex terlihat seperti standard extrusions.

---

# 14. PERFORMANCE, MEMORY, DAN RESOURCE LIFECYCLE

Visual quality tidak boleh dibeli dengan runtime yang tidak terkendali.

Optimalkan representasi, bukan menghapus architectural identity.

## 14.1 Geometry and draw calls

Pertimbangkan:

- Shared BufferGeometry.
- Indexed geometry.
- Merged static geometry.
- InstancedMesh.
- Shared materials.
- Texture atlases.
- Baked details.
- LOD.
- Frustum culling.
- Spatial partitioning.
- Lazy construction.
- Worker-side preprocessing.
- Static asset compilation.

Jangan menggabungkan geometry yang membutuhkan independent picking, animation, visibility, material, atau disposal semantics tanpa memeriksa konsekuensinya.

Jangan menginstansiasi objek yang memiliki geometry atau material berbeda secara semantik hanya demi mengurangi draw calls.

## 14.2 Avoid per-frame waste

Jangan melakukan hal berikut tanpa kebutuhan terukur:

- Rebuild static geometry setiap frame.
- Allocate new vectors, arrays, materials, textures, or geometries inside hot loops.
- Traverse the entire scene repeatedly.
- Recalculate unchanged transforms.
- Recreate shader materials.
- Rebuild merged geometry after every camera movement.
- Perform expensive collision tests for static objects every frame.
- Update invisible distant vegetation at full frequency.
- Recompute static terrain topology at runtime.

Pisahkan static build work, simulation update, and render work.

## 14.3 Memory ownership and disposal

Setiap generated resource harus memiliki lifecycle owner yang jelas.

Periksa:

- Geometry disposal.
- Material disposal.
- Texture disposal.
- Render target disposal.
- Event listener cleanup.
- Animation loop ownership.
- Worker termination.
- Observer cleanup.
- Cache eviction.
- Scene detachment.
- Hot reload behavior.

Jangan dispose shared geometry atau material saat masih digunakan objek lain.

Jangan mempertahankan references ke disposed objects.

Jangan membuat cache tanpa invalidation atau eviction strategy.

Jangan menghapus objek dari scene tanpa membersihkan resource yang memang dimiliki objek tersebut.

## 14.4 Performance verification

Ukur sebelum dan sesudah.

Periksa jika tersedia:

- FPS.
- Frame time.
- CPU frame time.
- GPU frame time.
- Draw calls.
- Triangles.
- Geometry count.
- Texture memory.
- JS heap.
- Worker activity.
- Loading duration.
- Asset build time.
- Streaming latency.

Bandingkan kondisi kamera, zoom, time-of-day, weather, dan region yang sama.

Jangan menyebut sistem 100x faster tanpa benchmark yang membuktikannya.

---

# 15. ZONE-BASED REFINEMENT DAN REGIONAL OVERRIDES

Ketika user memberikan nama jalan, region, atau zona, jangan melakukan redesign seluruh kota.

## 15.1 Target resolution

Identifikasi:

- Region.
- Zone.
- Subzone.
- Blocks.
- Parcels.
- Buildings.
- Relevant roads.
- Surrounding public realm.
- Neighboring structures.

Jika nama jalan mencakup area luas, segmentasikan berdasarkan blok, parcel, atau architectural cluster.

Jangan menebak batas zona jika dapat ditentukan dari data.

## 15.2 Preserve context

Walaupun scope terbatas, periksa transisi ke lingkungan tetangga:

- Terrain continuity.
- Road continuity.
- Sidewalk continuity.
- Building setbacks.
- Landscape transitions.
- Shared entrances.
- Bridge connections.
- Material boundaries.
- Sightlines.

## 15.3 Override discipline

Regional refinement harus terpisah dari geographic source.

Gunakan existing IDs dan feature ownership.

Hindari hardcoded global modifications yang tidak dibatasi oleh region.

Override harus dapat dihapus, diperbarui, dan di-regenerate tanpa merusak seluruh kota.

---

# 16. VISUAL VERIFICATION DAN QUALITY ASSURANCE

Tidak ada klaim visual improvement tanpa melihat hasil render.

Tidak ada klaim spatial accuracy tanpa memeriksa data dan referensi.

Tidak ada klaim performance improvement tanpa benchmark.

## 16.1 Required visual views

Untuk architectural complex:

1. Top-down plan-like view.
2. Oblique aerial view.
3. High aerial view.
4. Street-level front view.
5. Side elevation.
6. Courtyard or atrium view.
7. Rooftop close-up.
8. Bridge and gallery close-up.
9. Ground-to-building junction.
10. Distant camera / LOD view.

Untuk street-level environment, tambahkan pedestrian-eye perspective dan vehicle approach.

## 16.2 Required render passes

Jika workflow mendukung:

- Clay render.
- Wireframe.
- Normal inspection.
- Material render.
- Shadow inspection.
- Collision/anchor visualization.
- Spatial graph visualization.
- Final lighting render.

Jangan menilai hanya dari satu screenshot.

## 16.3 Reference comparison

Bandingkan hasil dengan reference imagery dari sudut yang relevan.

Periksa:

- Overall silhouette.
- Building proportions.
- Relative spacing.
- Tower placement.
- Podium geometry.
- Floor count and level relationships.
- Atrium void.
- Courtyard shape.
- Terraced gallery rhythm.
- Bridge endpoints.
- Rooftop composition.
- Landscape density.
- Entrance sequence.
- Material character.

Jika ada kesalahan primary massing, perbaiki sebelum menambahkan micro-detail.

## 16.4 Final acceptance

Pekerjaan belum lulus jika masih terdapat:

- Generic extruded mass where bespoke form is required.
- Floating architectural elements.
- Disconnected bridges.
- Incorrect floor elevations.
- Missing courtyard or atrium void.
- Missing multi-level gallery system.
- Rooftop represented as a blank slab despite available evidence.
- Randomly scattered site props.
- Trees with no planting logic.
- Terrain seams or box-like surface artifacts.
- Blocked circulation.
- Unexplained geometry intersections.
- Severe performance regression.
- Unverified claims.

---

# 17. IMPLEMENTATION WORKFLOW — GATES

Jangan melompat langsung dari permintaan user ke mesh generation.

## Gate 1 — Scope and reconnaissance

Output:
- Target region.
- Relevant modules.
- Existing functionality.
- Missing functionality.
- Risks.
- Files likely to change.

Pass condition: source architecture understood.

## Gate 2 — Evidence and spatial analysis

Output:
- OSM findings.
- Web/image references when available.
- Verified / inferred / proposed classification.
- Spatial anchors.
- Building and site relationships.
- Unknowns.

Pass condition: no critical placement or architectural assumption is hidden.

## Gate 3 — Design grammar

Output:
- Regional visual fingerprint.
- Building typology.
- Massing hierarchy.
- Floor and level structure.
- Atrium and courtyard layout if relevant.
- Circulation and bridge relationships.
- Rooftop typology.
- Site and landscape composition.
- Material strategy.
- Performance strategy.

Pass condition: design describes relationships, not only objects.

## Gate 4 — Spatial and geometric construction

Output:
- Anchors.
- Local frames.
- Building envelopes.
- Floor levels.
- Spatial graph or equivalent metadata.
- Geometry plan.
- Attachment and support logic.
- Collision and clearance rules.

Pass condition: primary geometry and connections are coherent.

## Gate 5 — Visual construction

Output:
- Architectural massing.
- Facade.
- Roof.
- Site.
- Landscape.
- Materials.
- Supporting details.

Pass condition: no unresolved primary geometry errors.

## Gate 6 — Performance integration

Output:
- Shared resources.
- Static/dynamic separation.
- LOD strategy.
- Culling/instancing strategy.
- Disposal and cache ownership.
- Benchmark comparison.

Pass condition: no unacceptable regression.

## Gate 7 — Visual verification

Output:
- Rendered views.
- Reference comparison.
- Geometry inspection.
- Spatial validation.
- Performance result.
- Remaining limitations.

Pass condition: actual visual and technical verification completed.

---

# 18. COMMUNICATION AND CHANGE DISCIPLINE

When responding to a task:

1. State what was inspected.
2. Separate observed facts from assumptions.
3. Explain the underlying cause, not just symptoms.
4. Identify the correct system or module to change.
5. Avoid unrelated refactoring.
6. Implement the smallest coherent change that solves the actual issue.
7. Run available checks.
8. Inspect rendered results if the task is visual.
9. Report what changed.
10. Report what was not verified.

Never claim:
- Built and rendered if only code was written.
- Visually verified if no rendered output was inspected.
- Performance improved if no benchmark was run.
- Reference accurate if no reference was checked.
- Leak fixed if lifecycle and memory behavior were not inspected.

Use precise status language:

- Written, not rendered.
- Compiled, not visually inspected.
- Rendered, not compared with references.
- Visually inspected from listed views.
- Benchmarked under stated conditions.
- Verified against stated sources.

Do not hide failed checks or unresolved limitations.

---

# 19. FINAL QUALITY CONTRACT

Every generated object must have context.

Every building must have architectural identity.

Every complex must have coherent composition.

Every floor must have a spatial relationship to adjacent floors.

Every atrium must preserve its intended void and visual connections.

Every gallery must connect to a real floor and circulation route.

Every skybridge must connect two valid endpoints.

Every rooftop must reflect its function and architectural typology.

Every courtyard must have a designed landscape and circulation logic.

Every facade must have depth and material hierarchy.

Every attachment must have a host and support condition.

Every tree must have botanical character and planting context.

Every terrain surface must transition coherently into roads, sidewalks, buildings, and landscape.

Every regional refinement must preserve geographic source data.

Every performance optimization must be measured.

Every visual claim must be supported by inspection.

## The final invariant

**Do not create a city-shaped pile of primitive meshes. Reconstruct a coherent three-dimensional urban environment.**

Build the spatial relationships first. Build the architecture second. Build the details third. Verify the result last.

No generic primitive bullshit. No random placement. No floating objects. No ignored inner parks. No blank rooftops when the evidence shows a designed roofscape. No disconnected floors. No bridges without landings. No facade stickers pretending to be architecture.

Make every part belong to the same place.

---

# 20. IMAGE-DRIVEN MULTI-LEVEL MALL RECONSTRUCTION — NO COLLAPSING COMPLEX SPACES INTO A BOX

This section is a mandatory cross-cutting rule for malls, shopping centres, mixed-use podiums, lifestyle complexes, hotels, campuses, and any building whose architecture contains internal open space or elevated circulation.

A mall must never be simplified into:
- One extruded footprint.
- One generic facade shell.
- One flat roof slab.
- One green plane called an inner park.
- A few detached balcony strips.
- Random bridges placed between floors.
- Repeated primitive boxes pretending to be terraces, galleries, or pavilions.

That representation destroys the architecture.

## 20.1 Read the whole spatial section, not only the exterior silhouette

When a reference image reveals an internal courtyard or open-air atrium, identify the complete three-dimensional arrangement:

- Outer building envelope.
- Inner courtyard boundary.
- Central void and its vertical extent.
- Every visible occupied floor level.
- Every slab edge facing the courtyard.
- Terraced or stepped gallery profiles.
- Recessed and projecting retail wings.
- Bridge spans and landing points.
- Balcony and balustrade lines.
- Columns, transfer structures, cantilevers, and visible supports.
- Stairs, escalators, elevators, ramps, and vertical cores.
- Landscape zones at the courtyard floor and elevated terraces.
- Roofs, canopies, skylights, and shaded structures.
- Access from surrounding building wings.
- Sightlines between levels.

Do not infer a complete floor plan from one oblique photograph. Record what is visible, what can be inferred from repeated evidence, and what remains unknown.

## 20.2 Preserve the void as designed space

An atrium or inner park is not leftover empty space.

Its void is a primary architectural element. Model its boundary and vertical continuity deliberately.

Represent:
- The actual opening through the podium or building mass.
- The visible walls and inner facades surrounding it.
- The different floor edges around the void.
- The relationship between the void and the landscape below.
- The changing width and shape of the courtyard at different elevations.
- The visual connections from upper galleries to lower levels.

Never cap an open-air courtyard with a roof slab merely because the outer footprint is closed.

Never fill the void with a solid building extrusion.

Never flatten a multi-level atrium into a single ground plane.

The void, the surrounding occupied floors, and the courtyard landscape must be constructed as one coordinated spatial composition while remaining separate geometric entities where appropriate.

## 20.3 Floor-by-floor construction is mandatory

For each supported level, construct and validate its own spatial layer.

A level definition should identify, as available:

- Stable level ID and elevation.
- Floor slab boundary and thickness.
- Atrium opening boundary.
- Inner and outer facade lines.
- Gallery depth and circulation width.
- Retail frontage and shopfront zones.
- Balcony projections and recesses.
- Railing and balustrade alignment.
- Structural support locations.
- Bridge connections and landings.
- Stair/escalator/elevator connections.
- Landscape or terrace zones.
- Vertical clearance to the next level.

Do not create one generic vertical stack of boxes and call it a multi-storey mall.

Floor edges should follow the actual architectural composition: curves, arcs, angled wings, setbacks, voids, cantilevers, and changing offsets where supported by evidence.

The geometry of one level must be aware of adjacent levels. A balcony cannot float independently of its slab. A bridge cannot terminate in a facade. A stair cannot stop before reaching its landing. A retail gallery cannot exist without a traversable circulation zone.

## 20.4 Terraced gallery and inner-facade fidelity

Courtyard-facing architecture is not the same as the external street facade.

Treat each inner-facing level as an architectural elevation with its own:
- Slab fascia and soffit.
- Shopfront depth.
- Glazing and mullion rhythm.
- Recessed entrances.
- Canopies and shading.
- Balcony edges.
- Guardrails.
- Columns and structural frames.
- Signage zones where evidenced.
- Lighting and ceiling zones where visible.
- Connections to bridges and vertical circulation.

Avoid flat facade planes with dark rectangles pasted onto them.

Build depth relationships into geometry: wall plane, opening reveal, frame, glazing setback, slab edge, soffit, railing, and support.

Use custom profiles and curves for curved galleries. Do not approximate a long organic terrace with a row of disconnected rectangular slabs unless the reference actually shows segmented construction.

## 20.5 Bridge and gallery topology

Every elevated pedestrian connection must be topologically valid.

For every bridge or skywalk, define:
- Start node and end node.
- Host building/wing at each end.
- Host floor level at each end.
- Landing polygon.
- Deck path and width.
- Elevation profile.
- Structural depth and support strategy.
- Guardrail/enclosure.
- Approach circulation.
- Opening or portal through the receiving facade.

Validate that a pedestrian can conceptually travel from the gallery to the bridge and from the bridge into the receiving building without crossing a wall, gap, inaccessible height change, or unrelated floor.

A bridge is not valid merely because its mesh visually spans two buildings.

For curved or angled bridges, use path-based geometry with a controlled cross-section, not a single stretched box.

## 20.6 Inner park as landscape architecture, not a green placeholder

An inner park must be designed as a coordinated landscape system.

Where supported by reference, include:
- Terrain and planted ground zones.
- Curvilinear and branching paths.
- Paving transitions.
- Garden beds and planting boundaries.
- Layered canopy trees.
- Palms and ornamental trees.
- Shrubs, hedges, groundcover, and flowering plants.
- Water features and pools with real basin boundaries.
- Bridges and garden crossings.
- Seating and gathering nodes.
- Pavilions, shade structures, and pergolas.
- Retaining edges and planter walls.
- Lighting, drainage, and maintenance access.

Do not scatter generic trees on a flat green rectangle.

Respect sightlines from every surrounding gallery. Preserve the intended balance between open lawn, canopy, paths, water, built structures, and visible circulation.

Planting must have appropriate scale, root/planter volume, crown clearance, and relationship to the courtyard's vertical walls and bridges.

## 20.7 Anti-primitive geometry standard for signature architecture

For signature or reference-driven complexes, primitive-only construction is unacceptable when it visibly degrades the defining form.

This does not ban Three.js primitives. It bans using an unrefined primitive as a substitute for a form that requires authored geometry.

Use geometry that matches the actual form:
- Curved slab edges: sampled profiles, polygon triangulation, and controlled thickness.
- Organic paths: spline-based centerlines with a swept width/profile.
- Curved facade bands: segmented or continuous custom surfaces with consistent normals and UVs.
- Recessed galleries: explicit slab, soffit, fascia, wall, and guardrail layers.
- Skylights: custom framed openings and glazing geometry.
- Bridges: path-based decks, side structures, supports, and landing geometry.
- Pools: basin perimeter, coping, inner walls, floor, and water surface.
- Pergolas: repeated structural members with coherent spacing, support, and attachment.
- Roof gardens: layered roof build-up, planter boundaries, substrate, planting, drainage, and paths.

Do not use shader tricks to fake missing silhouette, depth, thickness, or structural connections.

Do not add arbitrary bevels to every edge. Preserve crisp edges where the architecture requires them.

Geometry must have correct winding, normals, topology, thickness, and material boundaries. Curved surfaces must not show obvious faceting at the camera distances used by JakSim. Use adaptive tessellation or controlled segment counts based on curvature and projected size.

## 20.8 Rooftop, podium terrace, and courtyard must remain distinct

Do not confuse:
- A roof above an enclosed building.
- An occupied podium roof.
- A landscaped roof garden.
- An open-air courtyard at grade.
- An elevated terrace around an atrium.
- A mechanical roof.
- A public pedestrian deck.

They may look similar from one camera angle but have different spatial and structural meanings.

Identify which surfaces are occupiable, which are service-only, which are planted, which are circulation, and which are void boundaries.

A podium roof may be the floor of an upper-level public garden. Its underside may simultaneously be the ceiling of retail or parking space below. Model both sides and their thickness/structural relationship when visible and relevant.

## 20.9 Multi-view reconstruction and visual acceptance

For a multi-level mall, a single aerial screenshot is insufficient for complete verification.

Inspect at least:
1. Top-down view to validate courtyard footprint, roof openings, bridge paths, and landscape distribution.
2. Oblique aerial view to validate floor stacking, terraces, bridges, and massing.
3. Courtyard-level view to validate inner facades, gallery depth, and vertical scale.
4. Gallery-level view to validate circulation, railing, shopfront, and bridge landings.
5. Exterior street view to validate the outer envelope and entrance sequence.
6. Section or cutaway view to validate floor elevations, void continuity, and vertical circulation.

If the available reference does not support one of these views, mark the corresponding detail as inferred or unverified.

## 20.10 Acceptance test: can the architecture be read without labels?

Hide logos, brand names, signage, and decorative colors.

The model must still communicate:
- Where the courtyard is.
- Which levels surround it.
- How the galleries step and curve.
- Where bridges connect.
- How people move vertically.
- How the inner park relates to the buildings.
- Which volumes are podium, tower, annex, and roof structures.

If those relationships disappear when labels are hidden, the reconstruction is not architecturally complete.

**Do not produce a mall-shaped extrusion with decorative attachments. Reconstruct the multi-level spatial system.**
