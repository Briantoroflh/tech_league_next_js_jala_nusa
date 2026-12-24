export const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "Lomba Tech League API",
    version: "1.0.0",
    description:
      "OpenAPI contract for the Lomba Tech League backend. Authentication endpoints are provided by Better Auth.",
  },
  servers: [{ url: "/" }],
  tags: [
    { name: "System", description: "Health check and system status" },
    { name: "Auth", description: "Better Auth session and credential endpoints" },
    { name: "Ports", description: "Master dermaga dan koordinatnya" },
    { name: "Vessels", description: "Manajemen profil kapal (Modul 01)" },
    { name: "Session", description: "Pengalih role aktif pengguna (Modul 01)" },
    {
      name: "Market",
      description:
        "Sinkronisasi otomatis harga harian TPI, musim ikan, dan kalibrasi zona (Modul 02)",
    },
    {
      name: "Zones",
      description:
        "Daftar zona tangkap dari database beserta rotasi jenis ikan acak setiap 10 menit",
    },
    {
      name: "Trips",
      description:
        "Kalkulasi radius jangkauan BBM, kapasitas boks, dan estimasi untung bersih rencana melaut (Modul 04)",
    },
  ],
  paths: {
    "/api/health": {
      get: {
        tags: ["System"],
        summary: "Check backend and service health",
        operationId: "getHealth",
        responses: {
          "200": {
            description: "All checked services are available.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
                example: {
                  status: "ok",
                  services: { database: "ok", objectStorage: "ok" },
                },
              },
            },
          },
          "503": {
            description: "At least one checked service is unavailable.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/HealthResponse" },
                example: {
                  status: "unavailable",
                  services: { database: "ok", objectStorage: "unavailable" },
                },
              },
            },
          },
        },
      },
    },
    "/api/auth/sign-up/email": {
      post: {
        tags: ["Auth"],
        summary: "Create an account with email and password",
        description:
          "Creates the Better Auth account and synchronizes the submitted name, email, and optional profile fields to the application users table. The application role is assigned separately.",
        operationId: "signUpWithEmail",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/EmailSignUpRequest" },
            },
          },
        },
        responses: {
          "200": {
            description: "Account created and session established.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthResponse" },
              },
            },
          },
          "4XX": { $ref: "#/components/responses/AuthError" },
        },
      },
    },
    "/api/auth/sign-in/email": {
      post: {
        tags: ["Auth"],
        summary: "Sign in with email and password",
        operationId: "signInWithEmail",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/EmailSignInRequest" },
            },
          },
        },
        responses: {
          "200": {
            description: "Credentials accepted and session established.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/AuthResponse" },
              },
            },
          },
          "4XX": { $ref: "#/components/responses/AuthError" },
        },
      },
    },
    "/api/auth/get-session": {
      get: {
        tags: ["Auth"],
        summary: "Get the current session",
        operationId: "getSession",
        responses: {
          "200": {
            description: "Current session, or null when no user is signed in.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SessionResponse" },
              },
            },
          },
        },
      },
    },
    "/api/auth/sign-out": {
      post: {
        tags: ["Auth"],
        summary: "Sign out the current session",
        operationId: "signOut",
        responses: {
          "200": {
            description: "Session signed out.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { success: { type: "boolean" } },
                  required: ["success"],
                },
              },
            },
          },
          "4XX": { $ref: "#/components/responses/AuthError" },
        },
      },
    },
    "/api/ports": {
      get: {
        tags: ["Ports"],
        summary: "Daftar master dermaga",
        description:
          "Mengembalikan daftar master dermaga beserta koordinat latitude dan longitude, diurutkan berdasarkan nama dermaga (ASC).",
        operationId: "listPorts",
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: "search",
            in: "query",
            required: false,
            description: "Filter nama dermaga secara case-insensitive.",
            schema: { type: "string", maxLength: 100 },
          },
        ],
        responses: {
          "200": {
            description: "Daftar master dermaga berhasil diambil.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/PortListResponse" },
                example: {
                  data: [
                    {
                      portId: 1,
                      portName: "Dermaga Pelabuhanratu",
                      latitude: -6.9896,
                      longitude: 106.5413,
                    },
                  ],
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
        },
      },
    },
    "/api/vessels": {
      get: {
        tags: ["Vessels"],
        summary: "Daftar profil kapal",
        description:
          "Mengembalikan daftar profil kapal sesuai role aktif. Role NELAYAN hanya melihat kapal miliknya sendiri; role PETUGAS_DERMAGA melihat seluruh kapal.",
        operationId: "listVessels",
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: "homePortId",
            in: "query",
            required: false,
            description: "Filter berdasarkan ID dermaga asal (integer positif).",
            schema: { type: "integer", minimum: 1 },
          },
          {
            name: "search",
            in: "query",
            required: false,
            description: "Cari berdasarkan nama kapal atau nama nakhoda.",
            schema: { type: "string", maxLength: 100 },
          },
        ],
        responses: {
          "200": {
            description: "Daftar profil kapal berhasil diambil.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/VesselListResponse" },
                example: {
                  data: [
                    {
                      vesselId: 1,
                      ownerId: 1,
                      vesselName: "KM Bahari 02",
                      captainName: "Pak Budi",
                      engineHp: 24,
                      boxCapacityKg: 150,
                      fuelConsumptionLPerKm: 0.45,
                      homePort: {
                        portId: 1,
                        portName: "Dermaga Pelabuhanratu",
                        latitude: -6.9896,
                        longitude: 106.5413,
                      },
                      updatedAt: "2026-12-14T08:00:00.000Z",
                    },
                  ],
                  meta: {
                    total: 1,
                    activeRole: "NELAYAN",
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      post: {
        tags: ["Vessels"],
        summary: "Tambah profil kapal baru (Petugas Dermaga)",
        description:
          "Membuat profil kapal baru untuk nakhoda (user dengan role NELAYAN). Hanya dapat dijalankan oleh PETUGAS_DERMAGA.",
        operationId: "createVessel",
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CreateVesselRequest" },
              example: {
                ownerId: 1,
                vesselName: "KM Bahari 03",
                homePortId: 1,
                engineHp: 30,
                boxCapacityKg: 200,
                fuelConsumptionLPerKm: 0.55,
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Profil kapal berhasil dibuat.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/VesselDetailResponse" },
                example: {
                  data: {
                    vesselId: 2,
                    ownerId: 1,
                    vesselName: "KM Bahari 03",
                    captainName: "Pak Budi",
                    engineHp: 30,
                    boxCapacityKg: 200,
                    fuelConsumptionLPerKm: 0.55,
                    homePort: {
                      portId: 1,
                      portName: "Dermaga Pelabuhanratu",
                      latitude: -6.9896,
                      longitude: 106.5413,
                    },
                    updatedAt: "2026-12-14T08:15:00.000Z",
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/options/ports": {
      get: {
        tags: ["Options"],
        summary: "Opsi Select2 dermaga asal",
        description:
          "Endpoint khusus untuk komponen Select2/react-select dermaga asal. Terpisah dari API alur bisnis.",
        operationId: "listPortOptions",
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: "search",
            in: "query",
            required: false,
            description: "Filter label dermaga (case-insensitive).",
            schema: { type: "string", maxLength: 100 },
          },
        ],
        responses: {
          "200": {
            description: "Opsi dermaga berhasil diambil.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SelectOptionsResponse" },
                example: {
                  data: [
                    { value: 1, label: "Dermaga Pelabuhanratu" },
                    { value: 2, label: "Dermaga Muara Baru" },
                  ],
                },
              },
            },
          },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
        },
      },
    },
    "/api/options/captains": {
      get: {
        tags: ["Options"],
        summary: "Opsi Select2 nakhoda (role NELAYAN)",
        description:
          "Endpoint khusus untuk komponen Select2/react-select pemilihan nakhoda oleh Petugas Dermaga. Mencocokkan role_code = 'NELAYAN' atau role_name ILIKE '%nelayan%'.",
        operationId: "listCaptainOptions",
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: "search",
            in: "query",
            required: false,
            description: "Filter nama atau email nakhoda (case-insensitive).",
            schema: { type: "string", maxLength: 100 },
          },
        ],
        responses: {
          "200": {
            description: "Opsi nakhoda berhasil diambil.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SelectOptionsResponse" },
                example: {
                  data: [
                    {
                      value: 1,
                      label: "Pak Budi — demo.nelayan@jalanusa.id",
                    },
                  ],
                },
              },
            },
          },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
    },
    "/api/vessels/captains": {
      get: {
        tags: ["Vessels"],
        summary: "Daftar nakhoda (user role NELAYAN)",
        description:
          "Mengambil daftar user dengan role NELAYAN untuk dropdown pemilihan nakhoda saat Petugas Dermaga menambahkan kapal baru.",
        operationId: "listVesselCaptains",
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: "search",
            in: "query",
            required: false,
            description: "Filter nama atau email nakhoda (case-insensitive).",
            schema: { type: "string", maxLength: 100 },
          },
        ],
        responses: {
          "200": {
            description: "Daftar nakhoda berhasil diambil.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CaptainListResponse" },
                example: {
                  data: [
                    {
                      userId: 1,
                      fullName: "Pak Budi",
                      email: "demo.nelayan@jalanusa.id",
                    },
                  ],
                },
              },
            },
          },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
        },
      },
    },
    "/api/vessels/{id}": {
      get: {
        tags: ["Vessels"],
        summary: "Detail profil kapal",
        description:
          "Mengambil detail profil kapal berdasarkan vessel_id. Role NELAYAN hanya dapat mengakses kapal miliknya sendiri.",
        operationId: "getVesselById",
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "ID kapal (integer positif).",
            schema: { type: "integer", minimum: 1 },
          },
        ],
        responses: {
          "200": {
            description: "Detail profil kapal berhasil diambil.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/VesselDetailResponse" },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      put: {
        tags: ["Vessels"],
        summary: "Perbarui profil kapal",
        description:
          "Memperbarui profil kapal existing (beserta nama nakhoda jika captainName dikirim). Hanya pemilik kapal atau PETUGAS_DERMAGA yang diizinkan.",
        operationId: "updateVessel",
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "ID kapal (integer positif).",
            schema: { type: "integer", minimum: 1 },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/UpdateVesselRequest" },
              example: {
                vesselName: "KM Bahari 02",
                captainName: "Pak Budi Santoso",
                homePortId: 1,
                engineHp: 28,
                boxCapacityKg: 180,
                fuelConsumptionLPerKm: 0.5,
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Profil kapal berhasil diperbarui.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/VesselDetailResponse" },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
      delete: {
        tags: ["Vessels"],
        summary: "Hapus profil kapal (Petugas Dermaga)",
        description:
          "Menghapus profil kapal berdasarkan ID. Hanya dapat dijalankan oleh PETUGAS_DERMAGA. Mengembalikan 409 VESSEL_IN_USE jika kapal masih direferensikan oleh riwayat pelayaran.",
        operationId: "deleteVessel",
        security: [{ cookieAuth: [] }],
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            description: "ID kapal (integer positif).",
            schema: { type: "integer", minimum: 1 },
          },
        ],
        responses: {
          "200": {
            description: "Profil kapal berhasil dihapus.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/DeleteVesselResponse" },
                example: {
                  data: {
                    vesselId: 2,
                    deleted: true,
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "403": { $ref: "#/components/responses/ForbiddenError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
          "409": { $ref: "#/components/responses/VesselInUseError" },
        },
      },
    },
    "/api/session/role": {
      patch: {
        tags: ["Session"],
        summary: "Pengalih role aktif (NELAYAN vs PETUGAS_DERMAGA)",
        description:
          "Memperbarui users.role_id milik akun yang sedang login secara persisten antara NELAYAN dan PETUGAS_DERMAGA.",
        operationId: "switchSessionRole",
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SwitchRoleRequest" },
              example: {
                roleCode: "PETUGAS_DERMAGA",
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Role aktif berhasil diperbarui.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SessionRoleResponse" },
                example: {
                  data: {
                    userId: 1,
                    fullName: "Pak Budi",
                    email: "demo.nelayan@jalanusa.id",
                    isDemoAccount: true,
                    role: {
                      roleId: 2,
                      roleCode: "PETUGAS_DERMAGA",
                      roleName: "Petugas Dermaga",
                    },
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/market/sync": {
      post: {
        tags: ["Market"],
        summary: "Jalankan sinkronisasi otomatis harga harian TPI & musim ikan",
        description:
          "Menarik dan menormalisasi data dari dataset KKP (filter perikanan laut & buang anomali), lalu melakukan upsert idempoten ke fish_species, fish_market_prices, dan zone_fish_seasons untuk tanggal efektif WIB saat ini.",
        operationId: "syncMarketData",
        security: [{ cookieAuth: [] }],
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SyncMarketRequest" },
              example: { portId: 1, force: false },
            },
          },
        },
        responses: {
          "200": {
            description: "Sinkronisasi berhasil atau data hari ini sudah tersedia (idempoten).",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SyncMarketResponse" },
                example: {
                  data: {
                    syncedAt: "2026-12-19T04:00:00.000Z",
                    portId: 1,
                    portName: "TPI Pelabuhanratu",
                    source: "dataset-sintetis-pipp-kkp",
                    updatedCount: 7,
                    season: "Musim Barat / Peralihan",
                    commodities: [
                      {
                        fishId: 1,
                        commonName: "Tetengkek",
                        pricePerKg: 24838,
                        baselineCatchKg: 62,
                        effectiveDate: "2026-12-19",
                      },
                    ],
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "401": { $ref: "#/components/responses/UnauthorizedError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/market/prices": {
      get: {
        tags: ["Market"],
        summary: "Ambil harga TPI terbaru beserta faktor kalibrasi zona",
        description:
          "Mengembalikan daftar komoditas ikan laut, harga per kg, baselineCatchKg sesuai zona/bulan, faktor kalibrasi profit aktual dari v_zone_profit_calibration, serta timestamp sinkronisasi terakhir.",
        operationId: "getLatestMarketPrices",
        parameters: [
          {
            name: "portId",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1 },
            description: "Filter berdasarkan ID dermaga/TPI.",
          },
          {
            name: "zoneId",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1 },
            description: "Filter baseline tangkapan & kalibrasi berdasarkan ID zona.",
          },
          {
            name: "month",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1, maximum: 12 },
            description: "Nomor bulan (1-12) untuk musim ikan; default bulan berjalan WIB.",
          },
        ],
        responses: {
          "200": {
            description: "Daftar harga TPI terbaru dan kalibrasi zona.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/MarketPricesResponse" },
                example: {
                  data: {
                    portId: 1,
                    portName: "TPI Pelabuhanratu",
                    zoneId: null,
                    month: 12,
                    season: "Musim Barat / Peralihan",
                    lastSyncedAt: "2026-12-19T04:00:00.000Z",
                    source: "dataset-sintetis-pipp-kkp",
                    commodities: [
                      {
                        fishId: 1,
                        commonName: "Tetengkek",
                        pricePerKg: 24838,
                        baselineCatchKg: 62,
                        effectiveDate: "2026-12-19",
                      },
                    ],
                    calibrations: [
                      {
                        zoneId: 1,
                        completedTripsCount: 3,
                        avgActualProfit: 450000,
                        avgEstimatedNetProfit: 400000,
                        calibrationFactor: 1.0438,
                      },
                    ],
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
    "/api/zones": {
      get: {
        tags: ["Zones"],
        summary: "Ambil daftar zona tangkap & ikan terotasi tiap 10 menit",
        description:
          "Mengambil data zona tangkap dari tabel fishing_zones beserta jenis ikan dari fish_species, harga terbaru fish_market_prices, dan estimasi tangkapan dari zone_fish_seasons. Daftar ikan per zona diacak ulang secara otomatis setiap 10 menit berdasarkan bucket waktu. Saat portId dikirim, sistem mendeteksi arah hadap laut dermaga via Open-Meteo Marine API (batch 8 titik, dengan fallback cadangan) lalu menghitung koordinat zona ke arah laut terbuka.",
        operationId: "listZonesWithRotatedFish",
        parameters: [
          {
            name: "portId",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1 },
            description: "ID dermaga untuk lookup harga ikan TPI terbaru.",
          },
          {
            name: "month",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1, maximum: 12 },
            description: "Bulan musim tangkap (1-12). Default bulan saat ini.",
          },
        ],
        responses: {
          "200": {
            description: "Daftar zona tangkap dan ikan berhasil diambil.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ZonesListResponse" },
                example: {
                  data: {
                    rotationIntervalMinutes: 10,
                    rotationBucket: 2997780,
                    rotatedAt: "2026-12-21T03:40:00.000Z",
                    nextRotationAt: "2026-12-21T03:50:00.000Z",
                    month: 12,
                    portId: 1,
                    seaBearingDeg: 225,
                    seaBearingSource: "open-meteo-marine",
                    zones: [
                      {
                        zoneId: 1,
                        zoneCode: "ZONA_A",
                        zoneName: "Pesisir Selatan",
                        centerLat: -7.022,
                        centerLng: 106.475,
                        fishes: [
                          {
                            fishId: 1,
                            commonName: "Tongkol",
                            pricePerKg: 28750,
                            baselineCatchKg: 35,
                          },
                          {
                            fishId: 2,
                            commonName: "Kembung",
                            pricePerKg: 24000,
                            baselineCatchKg: 28,
                          },
                        ],
                      },
                    ],
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
        },
      },
    },
    "/api/zones/weather": {
      get: {
        tags: ["Zones"],
        summary: "Ambil cuaca laut real-time dan status keselamatan setiap zona tangkap",
        description:
          "Mengambil data tinggi ombak (Open-Meteo Marine API), kecepatan angin dalam knot, dan curah hujan (Open-Meteo Forecast API) secara paralel di server, menyimpan snapshot ke database (di-throttle 15 menit), mengklasifikasikan status keselamatan via view v_zone_weather_status, serta mendukung fallback otomatis dan mode simulasi badai Demo Juri.",
        operationId: "getZonesWeather",
        parameters: [
          {
            name: "simulateStorm",
            in: "query",
            required: false,
            schema: { type: "boolean", default: false },
            description:
              "Hook Demo Sandbox untuk memaksa Zona C/D memiliki waveHeightM > 1.8 (MERAH_BAHAYA, isSimulated: true) tanpa merusak data cuaca real.",
          },
          {
            name: "refresh",
            in: "query",
            required: false,
            schema: { type: "boolean", default: false },
            description:
              "Paksa ambil ulang dari Open-Meteo melewati cache in-memory.",
          },
        ],
        responses: {
          "200": {
            description: "Daftar zona beserta snapshot cuaca terbaru berhasil diambil.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ZonesWeatherResponse" },
                example: {
                  data: {
                    source: "open-meteo",
                    fetchedAt: "2026-12-21T14:20:00.000Z",
                    isFallback: false,
                    simulateStorm: false,
                    zones: [
                      {
                        zoneId: 2,
                        zoneCode: "ZONA_B",
                        zoneName: "Perairan Teluk Timur",
                        centerLat: -7.105,
                        centerLng: 106.352,
                        waveHeightM: 0.7,
                        windSpeedKnots: 8.0,
                        precipitationMm: 0.0,
                        safetyStatus: "HIJAU_AMAN",
                        isSimulated: false,
                        weatherId: 42,
                        recordedAt: "2026-12-21T14:20:00.000Z",
                      },
                    ],
                  },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/ValidationError" },
        },
      },
    },
    "/api/system/status": {
      get: {
        tags: ["System"],
        summary: "Cek kesehatan integrasi Open-Meteo, Telegram Posko, dan Auto-Sync Harga TPI",
        description:
          "Endpoint ringan untuk halaman landing guna menampilkan status integrasi cuaca laut (via backend, bukan fetch langsung dari browser), konfigurasi bot Telegram Posko, dan sinkronisasi harga TPI.",
        operationId: "getSystemStatus",
        responses: {
          "200": {
            description: "Status integrasi sistem berhasil diperiksa.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SystemStatusResponse" },
                example: {
                  data: {
                    checkedAt: "2026-12-21T14:20:00.000Z",
                    overallState: "online",
                    meteoWaveHeightM: 0.72,
                    meteoZoneName: "Perairan Teluk Timur",
                    meteoIsFallback: false,
                    integrations: [
                      {
                        id: "meteo",
                        label: "Cuaca Laut",
                        state: "online",
                        detail: "Open-Meteo aktif · Perairan Teluk Timur (0.7 m)",
                        latencyMs: 185,
                      },
                      {
                        id: "telegram",
                        label: "Notif Telegram",
                        state: "degraded",
                        detail:
                          "Mode demo lokal (token bot Telegram belum dikonfigurasi)",
                        latencyMs: null,
                      },
                      {
                        id: "tpi",
                        label: "Harga TPI",
                        state: "online",
                        detail: "Tersinkron · 6 komoditas",
                        latencyMs: null,
                      },
                    ],
                  },
                },
              },
            },
          },
        },
      },
    },
    "/api/trips/plans": {
      get: {
        tags: ["Trips"],
        summary: "Ambil daftar rencana melaut yang menunggu izin nelayan (WAITING_HITL)",
        description:
          "Mengembalikan daftar draft perencanaan hasil AI Agent Orchestrator yang berstatus WAITING_HITL dan masih dalam masa berlaku 7 hari sejak dibuat. Untuk role NELAYAN difilter berdasarkan pengguna saat ini; untuk PETUGAS_DERMAGA menampilkan seluruh draft aktif. Mendukung filter opsional query param vesselId.",
        operationId: "listPendingTripPlans",
        parameters: [
          {
            name: "vesselId",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1 },
            description: "Filter draft berdasarkan ID kapal.",
          },
        ],
        responses: {
          "200": {
            description: "Daftar draft rencana melaut menunggu izin berhasil diambil.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          sessionId: { type: "string" },
                          status: { type: "string", enum: ["WAITING_HITL"] },
                          vesselId: { type: "integer" },
                          vesselName: { type: "string" },
                          homePortName: { type: "string" },
                          fuelLiters: { type: "number" },
                          iceKg: { type: "number" },
                          departureTime: { type: "string" },
                          durationHours: { type: "number" },
                          returnEta: { type: "string" },
                          plannedDepartureAt: { type: "string", format: "date-time" },
                          estimatedReturnAt: { type: "string", format: "date-time" },
                          simulateStorm: { type: "boolean" },
                          maxRadiusKm: { type: "number" },
                          recommendedZoneId: { type: "integer", nullable: true },
                          zones: { type: "array", items: { type: "object" } },
                          aiBrief: { type: "string" },
                          telegramPreview: { type: "string" },
                          modelUsed: { type: "string" },
                          createdAt: { type: "string", format: "date-time" },
                          expiresAt: { type: "string", format: "date-time" },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          "401": {
            description: "Tidak terautentikasi.",
          },
        },
      },
    },
    "/api/trips/plans/{sessionId}": {
      delete: {
        tags: ["Trips"],
        summary: "Hapus draft rencana melaut berstatus WAITING_HITL",
        description:
          "Menghapus/membatalkan draft perencanaan hasil AI Agent Orchestrator dari daftar menunggu izin nelayan. Hanya berlaku untuk draft berstatus WAITING_HITL. Role NELAYAN hanya dapat menghapus draft miliknya sendiri; PETUGAS_DERMAGA dapat menghapus draft mana pun yang masih WAITING_HITL.",
        operationId: "deletePendingTripPlan",
        parameters: [
          {
            name: "sessionId",
            in: "path",
            required: true,
            schema: { type: "string" },
            description: "ID sesi draft perencanaan (WAITING_HITL).",
          },
        ],
        responses: {
          "200": {
            description: "Draft rencana berhasil dihapus dari daftar.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "object",
                      properties: {
                        sessionId: { type: "string" },
                        deleted: { type: "boolean", example: true },
                      },
                    },
                  },
                },
              },
            },
          },
          "401": {
            description: "Tidak terautentikasi.",
          },
          "403": {
            description: "Tidak memiliki izin untuk menghapus draft ini.",
          },
          "404": {
            description: "Draft perencanaan tidak ditemukan.",
          },
          "409": {
            description: "Hanya rencana berstatus WAITING_HITL yang dapat dihapus.",
          },
        },
      },
    },
    "/api/trips/plan": {
      post: {
        tags: ["Trips"],
        summary:
          "Jalankan AI Agent Orchestrator (ADK SequentialAgent + OpenRouter) hingga gerbang HITL",
        description:
          "Menjalankan 4 subtugas perencanaan melaut berurutan menggunakan Google ADK SequentialAgent (model OpenRouter) dengan FunctionTool ke Modul 01–04, mencatat log ke agent_trace_logs dan jobs/job_traces, lalu berhenti ketat pada status WAITING_HITL tanpa menyimpan trip atau mengirim Telegram.",
        operationId: "planTripWithAgent",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: [
                  "vesselId",
                  "fuelLiters",
                  "iceKg",
                  "departureTime",
                  "durationHours",
                ],
                properties: {
                  vesselId: { type: "integer", example: 1 },
                  fuelLiters: { type: "number", example: 40 },
                  iceKg: { type: "number", example: 50 },
                  departureTime: { type: "string", example: "04:30" },
                  durationHours: { type: "number", example: 8 },
                  simulateStorm: { type: "boolean", example: false },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description:
              "Draft rencana melaut berhasil dibuat dan berhenti pada status WAITING_HITL.",
          },
          "400": { description: "Payload tidak valid." },
          "401": { description: "Belum login." },
        },
      },
    },
    "/api/trips": {
      get: {
        tags: ["Trips"],
        summary: "Daftar riwayat pelayaran dengan filter dan paginasi",
        description:
          "Mengambil daftar pelayaran milik pengguna (atau seluruh kapal untuk PETUGAS_DERMAGA) dengan dukungan filter rentang waktu, kapal, status, pencarian teks, dan paginasi.",
        operationId: "listTrips",
        parameters: [
          {
            name: "range",
            in: "query",
            required: false,
            schema: { type: "string", enum: ["30", "90", "all"], default: "all" },
          },
          {
            name: "vesselId",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1 },
          },
          {
            name: "status",
            in: "query",
            required: false,
            schema: {
              type: "string",
              enum: [
                "DRAFT",
                "APPROVED",
                "IN_PROGRESS",
                "COMPLETED",
                "OVERDUE",
                "CANCELLED",
              ],
            },
          },
          {
            name: "q",
            in: "query",
            required: false,
            schema: { type: "string", maxLength: 100 },
            description: "Cari berdasarkan nama kapal, kode/nama zona, nakhoda, atau ID trip.",
          },
          {
            name: "page",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1, default: 1 },
          },
          {
            name: "pageSize",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1, maximum: 50, default: 5 },
          },
        ],
        responses: {
          "200": { description: "Daftar pelayaran dan metadata paginasi." },
          "400": { description: "Parameter query tidak valid." },
          "401": { description: "Belum login." },
        },
      },
      post: {
        tags: ["Trips"],
        summary:
          "Gerbang HITL: Setujui rencana melaut, simpan trip + checklist, dan kirim laporan Telegram Posko",
        description:
          "Menerima sessionId hasil POST /api/trips/plan dan selectedZoneId. Memvalidasi zona aman (!= MERAH_BAHAYA) & reachable dari draft resmi server, menjaga idempotency, menyimpan trip + checklist (Modul 06), mengirim notifikasi keberangkatan Telegram (Modul 08, partial failure safe), dan mengembalikan teks ringkasan WA Keluarga.",
        operationId: "approvePlannedTrip",
        parameters: [
          {
            name: "Idempotency-Key",
            in: "header",
            required: false,
            schema: { type: "string" },
            description: "Kunci idempotensi opsional untuk mencegah double-submit.",
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["sessionId", "selectedZoneId"],
                properties: {
                  sessionId: { type: "string", format: "uuid" },
                  selectedZoneId: { type: "integer", example: 2 },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description:
              "Rencana disetujui, trip & checklist tersimpan, notifikasi Telegram diproses.",
          },
          "200": {
            description:
              "Replay idempoten untuk sessionId yang sudah pernah disetujui.",
          },
          "400": { description: "Zona bahaya, di luar jangkauan, atau payload tidak valid." },
          "401": { description: "Belum login." },
          "404": { description: "Sesi perencanaan tidak ditemukan." },
          "409": { description: "Persetujuan untuk sesi ini sedang diproses." },
          "410": { description: "Draft perencanaan sudah kedaluwarsa." },
        },
      },
    },
    "/api/trips/insights": {
      get: {
        tags: ["Trips"],
        summary: "Ambil AI Insight riwayat pelayaran (keseluruhan atau per trip)",
        description:
          "Menghasilkan 3 insight singkat bergaya bullet indikator (negative/warning/positive) dari perbandingan riwayat perjalanan sebelumnya terhadap perjalanan terbaru atau perjalanan terpilih menggunakan LLM OpenRouter dengan cache PostgreSQL (`trip_insights`) dan fallback deterministik.",
        operationId: "getTripInsights",
        parameters: [
          {
            name: "tripId",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1 },
            description:
              "ID perjalanan tertentu untuk evaluasi mode SINGLE_TRIP; kosongkan untuk mode OVERALL.",
          },
          {
            name: "refresh",
            in: "query",
            required: false,
            schema: { type: "string", enum: ["true", "false", "1", "0"] },
            description:
              "Set true/1 untuk memaksa regenerasi insight dari LLM melewati cache.",
          },
        ],
        responses: {
          "200": {
            description:
              "Daftar 2-4 insight terstruktur berisi severity, headline, detail, mode, source (LLM/CACHE/FALLBACK), modelName, dan generatedAt.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "object",
                      required: [
                        "mode",
                        "tripId",
                        "tripCode",
                        "source",
                        "modelName",
                        "generatedAt",
                        "items",
                      ],
                      properties: {
                        mode: {
                          type: "string",
                          enum: ["OVERALL", "SINGLE_TRIP"],
                        },
                        tripId: { type: "integer", nullable: true },
                        tripCode: { type: "string", nullable: true },
                        source: {
                          type: "string",
                          enum: ["LLM", "CACHE", "FALLBACK"],
                        },
                        modelName: { type: "string", nullable: true },
                        generatedAt: { type: "string", format: "date-time" },
                        items: {
                          type: "array",
                          items: {
                            type: "object",
                            required: ["severity", "headline", "detail"],
                            properties: {
                              severity: {
                                type: "string",
                                enum: ["negative", "warning", "positive"],
                              },
                              headline: { type: "string" },
                              detail: { type: "string" },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          "400": { description: "Parameter query tidak valid." },
          "401": { description: "Belum login." },
          "404": { description: "Pengguna atau riwayat perjalanan tidak ditemukan." },
        },
      },
    },
    "/api/trips/active": {
      get: {
        tags: ["Trips"],
        summary: "Ambil pelayaran aktif beserta checklist, GPS terakhir, alert, dan log Telegram",
        description:
          "Mengembalikan objek pelayaran dengan status APPROVED, IN_PROGRESS, atau OVERDUE (diprioritaskan OVERDUE) atau null bila tidak ada pelayaran aktif.",
        operationId: "getActiveTrip",
        parameters: [
          {
            name: "vesselId",
            in: "query",
            required: false,
            schema: { type: "integer", minimum: 1 },
            description: "Filter opsional berdasarkan ID kapal.",
          },
        ],
        responses: {
          "200": {
            description:
              "Objek trip aktif (atau null) termasuk checklist[], lastKnownGps, overdueAlert, telegramLogs[], dan progressPct.",
          },
          "400": { description: "Parameter vesselId tidak valid." },
          "401": { description: "Belum login." },
        },
      },
    },
    "/api/trips/{id}": {
      get: {
        tags: ["Trips"],
        summary: "Detail lengkap satu pelayaran",
        description:
          "Mengembalikan detail pelayaran termasuk rute GPS, durasi, konsumsi solar, profit aktual vs estimasi, checklist yang digunakan, riwayat alert Watchdog, dan log laporan Telegram.",
        operationId: "getTripDetail",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer", minimum: 1 },
          },
        ],
        responses: {
          "200": { description: "Detail pelayaran." },
          "400": { description: "ID pelayaran tidak valid." },
          "401": { description: "Belum login." },
          "404": { description: "Pelayaran tidak ditemukan." },
        },
      },
    },
    "/api/trips/{id}/checklist": {
      patch: {
        tags: ["Trips"],
        summary: "Perbarui status centang satu item atau tandai semua siap",
        description:
          "Mendukung pembaruan item tunggal ({ itemId, isChecked }) atau pembaruan massal ({ markAllReady: true | false }).",
        operationId: "updateTripChecklist",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer", minimum: 1 },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                oneOf: [
                  {
                    type: "object",
                    required: ["itemId", "isChecked"],
                    properties: {
                      itemId: { type: "integer", example: 1 },
                      isChecked: { type: "boolean", example: true },
                    },
                  },
                  {
                    type: "object",
                    required: ["markAllReady"],
                    properties: {
                      markAllReady: { type: "boolean", example: true },
                    },
                  },
                ],
              },
            },
          },
        },
        responses: {
          "200": { description: "Checklist berhasil diperbarui." },
          "400": { description: "ID atau body request tidak valid." },
          "401": { description: "Belum login." },
          "403": { description: "Tidak memiliki akses ke kapal ini." },
          "404": { description: "Pelayaran atau item checklist tidak ditemukan." },
        },
      },
    },
    "/api/trips/{id}/checkin": {
      post: {
        tags: ["Trips"],
        summary: "Check-In selesai melaut (+ input profit aktual)",
        description:
          "Menutup pelayaran menjadi COMPLETED, menutup watchdog_alerts aktif ke VERIFIED_ARRIVED, mencatat trip_checkins (mendukung override oleh PETUGAS_DERMAGA), memicu job kalibrasi Modul 02, dan mengirim kabar pulang ke Telegram Posko (Modul 08).",
        operationId: "checkinTrip",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer", minimum: 1 },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["actualProfit"],
                properties: {
                  actualProfit: { type: "number", minimum: 0, example: 740000 },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Check-In selesai, trip ditutup ke COMPLETED." },
          "400": { description: "ID atau actualProfit tidak valid." },
          "401": { description: "Belum login." },
          "403": { description: "Tidak memiliki akses ke kapal ini." },
          "404": { description: "Pelayaran tidak ditemukan." },
          "409": { description: "Pelayaran sudah COMPLETED atau status tidak valid." },
        },
      },
    },
    "/api/trips/{id}/gps": {
      post: {
        tags: ["Safety Watchdog"],
        summary: "Rekam Last Known GPS (single atau batch sinkronisasi offline)",
        description:
          "Menyimpan koordinat GPS terakhir kapal saat sinyal pesisir masih tersedia (single point) atau menyinkronkan antrean titik GPS offline dari browser (batch `points[]` dengan `recordedAt` asli). Mendukung deteksi `zoneState`: `ONLINE`, `LEAVING_RANGE` (12–15 km), dan `OFFLINE_SYNC`.",
        operationId: "recordTripGps",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer", minimum: 1 },
            description: "ID pelayaran aktif.",
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                oneOf: [
                  {
                    type: "object",
                    required: ["latitude", "longitude"],
                    properties: {
                      latitude: { type: "number", minimum: -90, maximum: 90 },
                      longitude: { type: "number", minimum: -180, maximum: 180 },
                      recordedAt: { type: "string", format: "date-time" },
                      zoneState: {
                        type: "string",
                        enum: ["ONLINE", "LEAVING_RANGE", "OFFLINE_SYNC"],
                      },
                    },
                  },
                  {
                    type: "object",
                    required: ["points"],
                    properties: {
                      zoneState: {
                        type: "string",
                        enum: ["ONLINE", "LEAVING_RANGE", "OFFLINE_SYNC"],
                      },
                      points: {
                        type: "array",
                        minItems: 1,
                        maxItems: 100,
                        items: {
                          type: "object",
                          required: ["latitude", "longitude"],
                          properties: {
                            latitude: {
                              type: "number",
                              minimum: -90,
                              maximum: 90,
                            },
                            longitude: {
                              type: "number",
                              minimum: -180,
                              maximum: 180,
                            },
                            recordedAt: { type: "string", format: "date-time" },
                          },
                        },
                      },
                    },
                  },
                ],
              },
              example: {
                latitude: -7.0512,
                longitude: 106.468,
                zoneState: "ONLINE",
              },
            },
          },
        },
        responses: {
          "200": {
            description:
              "Koordinat GPS tersimpan ke trip_gps_logs beserta jarak dari dermaga dan link Google Maps.",
          },
          "400": { description: "ID trip atau koordinat GPS tidak valid." },
          "401": { description: "Belum login." },
          "403": { description: "Tidak memiliki akses ke pelayaran ini." },
          "404": { description: "Pelayaran tidak ditemukan." },
          "409": { description: "Pelayaran sudah tidak aktif." },
        },
      },
    },
    "/api/trips/{id}/watchdog/trigger": {
      post: {
        tags: ["Safety Watchdog"],
        summary: "Picu pengecekan darurat Overdue Watchdog",
        description:
          "Menyimpan koordinat override (opsional saat `isSimulated: true`), mengecek ulang cuaca laut terbaru, mengubah status trip menjadi `OVERDUE`, membuat record `watchdog_alerts` (`OPEN`), mengirim notifikasi Telegram Posko beserta link Google Maps, dan mencatat event `ALARM_ACTIVE` ke Agent Trace. Dilengkapi deduplikasi/cooldown 30 menit untuk pemicu non-simulasi.",
        operationId: "triggerOverdueWatchdog",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer", minimum: 1 },
            description: "ID pelayaran aktif.",
          },
        ],
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  isSimulated: { type: "boolean", default: false },
                  overrideLat: { type: "number", minimum: -90, maximum: 90 },
                  overrideLng: { type: "number", minimum: -180, maximum: 180 },
                  sessionId: { type: "string" },
                },
              },
              example: {
                isSimulated: true,
                overrideLat: -7.0512,
                overrideLng: 106.468,
              },
            },
          },
        },
        responses: {
          "200": {
            description:
              "Peringatan watchdog dibuat, status trip OVERDUE, notifikasi Telegram dikirim.",
          },
          "400": { description: "ID trip atau body tidak valid." },
          "401": { description: "Belum login." },
          "404": { description: "Pelayaran tidak ditemukan." },
          "409": { description: "Pelayaran sudah tidak aktif." },
          "422": { description: "Data snapshot cuaca zona belum tersedia." },
        },
      },
    },
    "/api/watchdog/alerts/{id}/resolve": {
      patch: {
        tags: ["Safety Watchdog"],
        summary: "Verifikasi HITL Petugas Dermaga atas peringatan watchdog",
        description:
          "Khusus role `PETUGAS_DERMAGA`. Menandai peringatan sebagai `VERIFIED_ARRIVED` (menutup alarm dan trip ke `COMPLETED`) atau `ESCALATED_SAR` (menandai siap koordinasi/eskalasi ke tim SAR).",
        operationId: "resolveWatchdogAlert",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer", minimum: 1 },
            description: "ID peringatan watchdog.",
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["resolutionStatus"],
                properties: {
                  resolutionStatus: {
                    type: "string",
                    enum: ["VERIFIED_ARRIVED", "ESCALATED_SAR"],
                  },
                  verificationNotes: { type: "string", maxLength: 500 },
                },
              },
              example: {
                resolutionStatus: "VERIFIED_ARRIVED",
                verificationNotes:
                  "Kapal sudah sandar, baterai HP nakhoda habis.",
              },
            },
          },
        },
        responses: {
          "200": {
            description:
              "Peringatan berhasil diverifikasi beserta catatan `verifiedBy` dan `verifiedAt`.",
          },
          "400": { description: "ID alert atau body tidak valid." },
          "401": { description: "Belum login." },
          "403": { description: "Hanya PETUGAS_DERMAGA yang diizinkan." },
          "404": { description: "Peringatan watchdog tidak ditemukan." },
        },
      },
    },
    "/api/watchdog/scan": {
      post: {
        tags: ["Safety Watchdog"],
        summary: "Jalankan pemindaian berkala kapal terlambat pulang (Cron/Scheduler)",
        description:
          "Memindai seluruh trip aktif yang melewati toleransi 90 menit dari ETA dan memicu Overdue Watchdog otomatis. Dapat diakses dengan Bearer `WATCHDOG_CRON_SECRET` atau oleh `PETUGAS_DERMAGA`.",
        operationId: "scanOverdueTrips",
        responses: {
          "200": { description: "Hasil pemindaian watchdog berhasil dikembalikan." },
          "401": { description: "Belum login / token cron tidak valid." },
          "403": { description: "Tidak memiliki hak akses scheduler/petugas." },
        },
      },
    },
    "/api/dashboard/summary": {
      get: {
        tags: ["Dashboard"],
        summary: "Ringkasan statistik Dashboard dan preview trip aktif",
        description:
          "Mengembalikan total trip, tingkat keberhasilan, estimasi & profit aktual bulan ini, okupansi kapal, serta ringkasan trip aktif dengan cache singkat 60 detik per user/role.",
        operationId: "getDashboardSummary",
        responses: {
          "200": { description: "Ringkasan dashboard berhasil dimuat." },
          "401": { description: "Belum login." },
        },
      },
    },
    "/api/dashboard/officer-overview": {
      get: {
        tags: ["Dashboard"],
        summary: "Ringkasan lengkap Dashboard Posko untuk Petugas Dermaga",
        description:
          "Endpoint agregat khusus role PETUGAS_DERMAGA untuk menampilkan Dashboard Piramid Terbalik (Tier 1–4): ringkasan KPI armada, daftar alert overdue aktif (OPEN & ESCALATED_SAR) beserta cuaca & GPS terakhir, daftar pelayaran aktif lintas armada beserta progress & checklist, log Telegram posko, riwayat resolusi alert, audit trip selesai, serta kesiapan armada.",
        operationId: "getOfficerDashboardOverview",
        responses: {
          "200": {
            description: "Ringkasan dashboard petugas dermaga berhasil dimuat.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "object",
                      properties: {
                        summary: { type: "object" },
                        overdueAlerts: {
                          type: "array",
                          items: { type: "object" },
                        },
                        activeVoyages: {
                          type: "array",
                          items: { type: "object" },
                        },
                        recentTelegramLogs: {
                          type: "array",
                          items: { type: "object" },
                        },
                        recentResolvedAlerts: {
                          type: "array",
                          items: { type: "object" },
                        },
                        recentCompletedTrips: {
                          type: "array",
                          items: { type: "object" },
                        },
                        fleetReadiness: {
                          type: "object",
                          properties: {
                            totalVessels: { type: "integer" },
                            vesselsAtSea: { type: "integer" },
                            vesselsDocked: { type: "integer" },
                            ports: {
                              type: "array",
                              items: { type: "string" },
                            },
                          },
                        },
                        generatedAt: { type: "string", format: "date-time" },
                      },
                    },
                  },
                },
              },
            },
          },
          "401": { description: "Belum login." },
          "403": {
            description:
              "Akses ditolak. Endpoint ini khusus untuk role PETUGAS_DERMAGA.",
          },
        },
      },
    },
    "/api/hazards/active": {
      get: {
        tags: ["Safety Watchdog"],
        summary: "Daftar peringatan bencana laut aktif (gempa, tsunami, gelombang ekstrem)",
        description:
          "Mengembalikan peringatan bencana laut aktif, daftar kapal terdampak beserta status Saya Aman / SOS dan GPS terakhir, serta ringkasan arahan evakuasi mandiri sesuai posisi kapal nelayan.",
        operationId: "getActiveHazards",
        responses: {
          "200": { description: "Data peringatan bencana aktif berhasil dimuat." },
          "401": { description: "Belum login." },
        },
      },
    },
    "/api/hazards/scan": {
      post: {
        tags: ["Safety Watchdog"],
        summary: "Pindai feed gempa BMKG dan cuaca gelombang ekstrem (>= 2,5 m)",
        description:
          "Khusus PETUGAS_DERMAGA atau scheduler resmi (Bearer WATCHDOG_CRON_SECRET). Mengecek feed BMKG autogempa.json dan cuaca laut zona tangkap untuk membuat peringatan bencana laut baru serta mengirim notifikasi Telegram posko.",
        operationId: "scanMarineHazards",
        responses: {
          "200": { description: "Pemindaian bencana laut selesai." },
          "401": { description: "Belum login / token cron tidak valid." },
          "403": { description: "Hanya PETUGAS_DERMAGA yang diizinkan." },
        },
      },
    },
    "/api/hazards/simulate": {
      post: {
        tags: ["Safety Watchdog"],
        summary: "Simulasikan peringatan gempa tsunami atau gelombang ekstrem (demo)",
        description:
          "Khusus PETUGAS_DERMAGA. Membuat peringatan simulasi bertanda isSimulated=true untuk seluruh kapal aktif, menghitung arahan evakuasi mandiri berdasarkan posisi kapal, dan mengirim alert ke Telegram posko.",
        operationId: "simulateMarineHazard",
        requestBody: {
          required: false,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  hazardType: {
                    type: "string",
                    enum: ["TSUNAMI_EARTHQUAKE", "EXTREME_WAVE"],
                    default: "TSUNAMI_EARTHQUAKE",
                  },
                  magnitude: { type: "number", example: 7.4 },
                  depthKm: { type: "number", example: 15 },
                  waveHeightM: { type: "number", example: 3.4 },
                  epicenterLat: { type: "number", example: -7.25 },
                  epicenterLng: { type: "number", example: 106.35 },
                },
              },
            },
          },
        },
        responses: {
          "201": { description: "Simulasi bencana laut berhasil dibuat." },
          "400": { description: "Input tidak valid." },
          "401": { description: "Belum login." },
          "403": { description: "Hanya PETUGAS_DERMAGA yang diizinkan." },
        },
      },
    },
    "/api/hazards/{id}/respond": {
      post: {
        tags: ["Safety Watchdog"],
        summary: "Lapor status 'Saya Aman' (SAFE) atau darurat 'SOS' beserta GPS terakhir",
        description:
          "Nelayan (pemilik/nakhoda) atau PETUGAS_DERMAGA mengirim status keselamatan kapal terhadap peringatan bencana aktif. Bila koordinat GPS dikirim, otomatis direkam ke trip_gps_logs. Status SOS langsung mengirim notifikasi darurat ke Telegram posko.",
        operationId: "respondToMarineHazard",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
            description: "ID peringatan bencana (hazard_event_id).",
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["tripId", "responseStatus"],
                properties: {
                  tripId: { type: "integer", example: 1 },
                  responseStatus: {
                    type: "string",
                    enum: ["SAFE", "SOS"],
                  },
                  latitude: { type: "number", example: -7.0812 },
                  longitude: { type: "number", example: 106.4123 },
                  notes: { type: "string", example: "Kapal menjauh ke laut dalam." },
                },
              },
            },
          },
        },
        responses: {
          "200": { description: "Respons keselamatan berhasil dicatat." },
          "400": { description: "Input atau ID tidak valid." },
          "401": { description: "Belum login." },
          "403": { description: "Tidak memiliki akses ke pelayaran ini." },
          "404": { description: "Peringatan atau pelayaran tidak ditemukan." },
        },
      },
    },
    "/api/hazards/{id}/resolve": {
      patch: {
        tags: ["Safety Watchdog"],
        summary: "Cabut / selesaikan peringatan bencana laut aktif",
        description:
          "Khusus PETUGAS_DERMAGA. Mengubah status peringatan bencana menjadi RESOLVED setelah situasi laut dinyatakan aman.",
        operationId: "resolveMarineHazard",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "integer" },
            description: "ID peringatan bencana (hazard_event_id).",
          },
        ],
        responses: {
          "200": { description: "Peringatan bencana berhasil diselesaikan." },
          "400": { description: "ID tidak valid." },
          "401": { description: "Belum login." },
          "403": { description: "Hanya PETUGAS_DERMAGA yang diizinkan." },
          "404": { description: "Peringatan tidak ditemukan." },
        },
      },
    },
    "/api/trips/calculate": {
      post: {
        tags: ["Trips"],
        summary: "Hitung ulang preview jangkauan & estimasi untung bersih tiap zona",
        description:
          "Menjalankan mesin kalkulasi profit server-side (Modul 04) tanpa menulis log agent_trace_logs atau jobs. Menggunakan jarak Haversine antara dermaga asal kapal dan koordinat zona tangkap, harga solar/es dari config server, data cuaca laut, serta kalibrasi profit aktual.",
        operationId: "calculateTripProfit",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/TripCalculateRequest" },
              example: {
                vesselId: 1,
                fuelLiters: 40,
                iceKg: 50,
                departureTime: "04:30",
                durationHours: 8,
                simulateStorm: false,
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Hasil evaluasi profit dan keselamatan seluruh zona tangkap.",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["data"],
                  properties: {
                    data: { $ref: "#/components/schemas/TripCalculateResponse" },
                  },
                },
                example: {
                  data: {
                    vesselId: 1,
                    vesselName: "KM Bahari 02",
                    homePortName: "Dermaga Pelabuhanratu",
                    homePortLat: -6.988,
                    homePortLng: 106.544,
                    fuelLiters: 40,
                    iceKg: 50,
                    fuelPricePerLiter: 10000,
                    icePricePerKg: 1400,
                    departureTime: "04:30",
                    durationHours: 8,
                    returnEta: "12:30",
                    maxRadiusKm: 32,
                    simulateStorm: false,
                    recommendedZoneId: 2,
                    zones: [
                      {
                        zoneId: 2,
                        zoneCode: "Zona B",
                        zoneName: "Perairan Teluk Timur",
                        centerLat: -7.105,
                        centerLng: 106.352,
                        distanceKm: 24.8,
                        targets: ["Tongkol", "Cakalang"],
                        tpiPricePerKg: 28750,
                        baseCatchKg: 40,
                        reachable: true,
                        requiredFuelLiters: 31,
                        blockedByDanger: false,
                        waveHeightM: 0.7,
                        windSpeedKnots: 8.2,
                        safetyStatus: "HIJAU_AMAN",
                        catchKg: 41,
                        grossIncome: 1178750,
                        fuelCost: 400000,
                        iceCost: 70000,
                        netProfit: 708750,
                        calibrationFactor: 1.03,
                        calibrationPct: 3,
                        completedTripsCount: 1,
                      },
                    ],
                    cached: false,
                    calculatedAt: "2026-12-21T14:30:00.000Z",
                  },
                },
              },
            },
          },
          "400": {
            description: "Body JSON tidak valid atau parameter gagal validasi Zod.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ApiErrorResponse" },
                example: {
                  error: {
                    code: "VALIDATION_ERROR",
                    message: "Input tidak valid",
                    details: [
                      {
                        field: "fuelLiters",
                        message: "fuelLiters harus lebih besar dari 0",
                      },
                    ],
                  },
                },
              },
            },
          },
          "404": { $ref: "#/components/responses/NotFoundError" },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      cookieAuth: {
        type: "apiKey",
        in: "cookie",
        name: "better-auth.session_token",
        description: "Session cookie yang dibuat oleh Better Auth setelah login.",
      },
    },
    schemas: {
      HealthResponse: {
        type: "object",
        properties: {
          status: { type: "string", enum: ["ok", "unavailable"] },
          services: {
            type: "object",
            properties: {
              database: { type: "string", enum: ["ok", "unavailable"] },
              objectStorage: { type: "string", enum: ["ok", "unavailable"] },
            },
            required: ["database", "objectStorage"],
          },
        },
        required: ["status", "services"],
      },
      EmailSignUpRequest: {
        type: "object",
        properties: {
          name: { type: "string" },
          email: { type: "string", format: "email" },
          password: { type: "string", format: "password" },
          phoneNumber: {
            type: "string",
            maxLength: 20,
            description: "Optional phone number.",
          },
          address: { type: "string", description: "Optional address." },
          gender: {
            type: "string",
            maxLength: 20,
            description: "Optional gender.",
          },
          age: {
            type: "integer",
            minimum: 0,
            maximum: 150,
            description: "Optional age in years.",
          },
          nik: {
            type: "string",
            pattern: "^\\d{16}$",
            description: "Optional 16-digit Indonesian identity number.",
          },
          photoUser: {
            type: "string",
            description: "Optional user photo URL or storage key.",
          },
        },
        required: ["name", "email", "password"],
      },
      EmailSignInRequest: {
        type: "object",
        properties: {
          email: { type: "string", format: "email" },
          password: { type: "string", format: "password" },
          rememberMe: { type: "boolean" },
          callbackURL: { type: "string", format: "uri" },
        },
        required: ["email", "password"],
      },
      AuthResponse: {
        type: "object",
        description:
          "Better Auth response containing the user and session; session cookies are set in response headers.",
        properties: {
          token: { type: "string", nullable: true },
          user: { type: "object", additionalProperties: true },
        },
        required: ["token", "user"],
      },
      SessionResponse: {
        type: "object",
        nullable: true,
        properties: {
          session: { type: "object", additionalProperties: true },
          user: { type: "object", additionalProperties: true },
        },
        required: ["session", "user"],
      },
      PortDto: {
        type: "object",
        properties: {
          portId: { type: "integer" },
          portName: { type: "string" },
          latitude: { type: "number" },
          longitude: { type: "number" },
        },
        required: ["portId", "portName", "latitude", "longitude"],
      },
      PortListResponse: {
        type: "object",
        properties: {
          data: {
            type: "array",
            items: { $ref: "#/components/schemas/PortDto" },
          },
        },
        required: ["data"],
      },
      RoleCode: {
        type: "string",
        enum: ["NELAYAN", "PETUGAS_DERMAGA"],
      },
      RoleDto: {
        type: "object",
        properties: {
          roleId: { type: "integer" },
          roleCode: { $ref: "#/components/schemas/RoleCode" },
          roleName: { type: "string" },
        },
        required: ["roleId", "roleCode", "roleName"],
      },
      VesselOwnerDto: {
        type: "object",
        properties: {
          userId: { type: "integer" },
          fullName: { type: "string" },
          roleCode: { type: "string", enum: ["NELAYAN", "PETUGAS_DERMAGA"] },
          roleName: { type: "string" },
          phoneNumber: { type: "string", nullable: true },
          email: { type: "string", nullable: true },
          address: { type: "string", nullable: true },
          gender: { type: "string", nullable: true },
          age: { type: "integer", nullable: true },
          nik: { type: "string", nullable: true },
        },
        required: [
          "userId",
          "fullName",
          "roleCode",
          "roleName",
          "phoneNumber",
          "email",
          "address",
          "gender",
          "age",
          "nik",
        ],
      },
      VesselProfileDto: {
        type: "object",
        properties: {
          vesselId: { type: "integer" },
          ownerId: { type: "integer" },
          vesselName: { type: "string" },
          captainName: { type: "string" },
          owner: { $ref: "#/components/schemas/VesselOwnerDto" },
          engineHp: { type: "integer" },
          boxCapacityKg: { type: "number" },
          fuelConsumptionLPerKm: { type: "number" },
          homePort: { $ref: "#/components/schemas/PortDto" },
          updatedAt: { type: "string", format: "date-time" },
        },
        required: [
          "vesselId",
          "ownerId",
          "vesselName",
          "captainName",
          "owner",
          "engineHp",
          "boxCapacityKg",
          "fuelConsumptionLPerKm",
          "homePort",
          "updatedAt",
        ],
      },
      MarketCommodityDto: {
        type: "object",
        properties: {
          fishId: { type: "integer" },
          commonName: { type: "string" },
          pricePerKg: { type: "number" },
          baselineCatchKg: { type: "number", nullable: true },
          effectiveDate: { type: "string", format: "date" },
        },
        required: [
          "fishId",
          "commonName",
          "pricePerKg",
          "baselineCatchKg",
          "effectiveDate",
        ],
      },
      ZoneCalibrationDto: {
        type: "object",
        properties: {
          zoneId: { type: "integer" },
          completedTripsCount: { type: "integer" },
          avgActualProfit: { type: "number", nullable: true },
          avgEstimatedNetProfit: { type: "number", nullable: true },
          calibrationFactor: { type: "number" },
        },
        required: [
          "zoneId",
          "completedTripsCount",
          "avgActualProfit",
          "avgEstimatedNetProfit",
          "calibrationFactor",
        ],
      },
      SyncMarketRequest: {
        type: "object",
        properties: {
          portId: { type: "integer", minimum: 1 },
          force: { type: "boolean", default: false },
        },
      },
      SyncMarketResponse: {
        type: "object",
        properties: {
          data: {
            type: "object",
            properties: {
              syncedAt: { type: "string", format: "date-time" },
              portId: { type: "integer" },
              portName: { type: "string" },
              source: { type: "string" },
              updatedCount: { type: "integer" },
              season: { type: "string" },
              commodities: {
                type: "array",
                items: { $ref: "#/components/schemas/MarketCommodityDto" },
              },
            },
            required: [
              "syncedAt",
              "portId",
              "portName",
              "source",
              "updatedCount",
              "season",
              "commodities",
            ],
          },
        },
        required: ["data"],
      },
      ZonesListResponse: {
        type: "object",
        properties: {
          data: {
            type: "object",
            properties: {
              rotationIntervalMinutes: { type: "integer", example: 10 },
              rotationBucket: { type: "integer" },
              rotatedAt: { type: "string", format: "date-time" },
              nextRotationAt: { type: "string", format: "date-time" },
              month: { type: "integer", minimum: 1, maximum: 12 },
              portId: { type: "integer", nullable: true },
              seaBearingDeg: {
                type: "number",
                nullable: true,
                description: "Arah hadap laut dermaga (0-360 derajat).",
              },
              seaBearingSource: {
                type: "string",
                enum: ["open-meteo-marine", "fallback"],
                nullable: true,
              },
              zones: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    zoneId: { type: "integer" },
                    zoneCode: { type: "string" },
                    zoneName: { type: "string" },
                    centerLat: { type: "number" },
                    centerLng: { type: "number" },
                    fishes: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          fishId: { type: "integer" },
                          commonName: { type: "string" },
                          pricePerKg: { type: "number" },
                          baselineCatchKg: { type: "number" },
                        },
                        required: [
                          "fishId",
                          "commonName",
                          "pricePerKg",
                          "baselineCatchKg",
                        ],
                      },
                    },
                  },
                  required: [
                    "zoneId",
                    "zoneCode",
                    "zoneName",
                    "centerLat",
                    "centerLng",
                    "fishes",
                  ],
                },
              },
            },
            required: [
              "rotationIntervalMinutes",
              "rotationBucket",
              "rotatedAt",
              "nextRotationAt",
              "month",
              "portId",
              "seaBearingDeg",
              "seaBearingSource",
              "zones",
            ],
          },
        },
        required: ["data"],
      },
      ZoneWeatherDto: {
        type: "object",
        properties: {
          zoneId: { type: "integer" },
          zoneCode: { type: "string" },
          zoneName: { type: "string" },
          centerLat: { type: "number" },
          centerLng: { type: "number" },
          waveHeightM: { type: "number" },
          windSpeedKnots: { type: "number" },
          precipitationMm: { type: "number" },
          safetyStatus: {
            type: "string",
            enum: ["HIJAU_AMAN", "KUNING_WASPADA", "MERAH_BAHAYA"],
          },
          isSimulated: { type: "boolean" },
          weatherId: { type: "integer", nullable: true },
          recordedAt: { type: "string", format: "date-time" },
        },
        required: [
          "zoneId",
          "zoneCode",
          "zoneName",
          "centerLat",
          "centerLng",
          "waveHeightM",
          "windSpeedKnots",
          "precipitationMm",
          "safetyStatus",
          "isSimulated",
          "weatherId",
          "recordedAt",
        ],
      },
      ZonesWeatherResponse: {
        type: "object",
        properties: {
          data: {
            type: "object",
            properties: {
              source: {
                type: "string",
                enum: ["open-meteo", "db-snapshot", "fallback"],
              },
              fetchedAt: { type: "string", format: "date-time" },
              isFallback: { type: "boolean" },
              simulateStorm: { type: "boolean" },
              zones: {
                type: "array",
                items: { $ref: "#/components/schemas/ZoneWeatherDto" },
              },
            },
            required: [
              "source",
              "fetchedAt",
              "isFallback",
              "simulateStorm",
              "zones",
            ],
          },
        },
        required: ["data"],
      },
      IntegrationStatusDto: {
        type: "object",
        properties: {
          id: { type: "string", enum: ["meteo", "telegram", "tpi"] },
          label: { type: "string" },
          state: { type: "string", enum: ["online", "degraded", "offline"] },
          detail: { type: "string" },
          latencyMs: { type: "number", nullable: true },
        },
        required: ["id", "label", "state", "detail", "latencyMs"],
      },
      SystemStatusResponse: {
        type: "object",
        properties: {
          data: {
            type: "object",
            properties: {
              checkedAt: { type: "string", format: "date-time" },
              overallState: {
                type: "string",
                enum: ["online", "degraded", "offline"],
              },
              meteoWaveHeightM: { type: "number", nullable: true },
              meteoZoneName: { type: "string", nullable: true },
              meteoIsFallback: { type: "boolean" },
              integrations: {
                type: "array",
                items: { $ref: "#/components/schemas/IntegrationStatusDto" },
              },
            },
            required: [
              "checkedAt",
              "overallState",
              "meteoWaveHeightM",
              "meteoZoneName",
              "meteoIsFallback",
              "integrations",
            ],
          },
        },
        required: ["data"],
      },
      MarketPricesResponse: {
        type: "object",
        properties: {
          data: {
            type: "object",
            properties: {
              portId: { type: "integer", nullable: true },
              portName: { type: "string", nullable: true },
              zoneId: { type: "integer", nullable: true },
              month: { type: "integer", minimum: 1, maximum: 12 },
              season: { type: "string" },
              lastSyncedAt: {
                type: "string",
                format: "date-time",
                nullable: true,
              },
              source: { type: "string", nullable: true },
              commodities: {
                type: "array",
                items: { $ref: "#/components/schemas/MarketCommodityDto" },
              },
              calibrations: {
                type: "array",
                items: { $ref: "#/components/schemas/ZoneCalibrationDto" },
              },
            },
            required: [
              "portId",
              "portName",
              "zoneId",
              "month",
              "season",
              "lastSyncedAt",
              "source",
              "commodities",
              "calibrations",
            ],
          },
        },
        required: ["data"],
      },
      VesselListResponse: {
        type: "object",
        properties: {
          data: {
            type: "array",
            items: { $ref: "#/components/schemas/VesselProfileDto" },
          },
          meta: {
            type: "object",
            properties: {
              total: { type: "integer" },
              activeRole: { $ref: "#/components/schemas/RoleCode" },
              currentUserFullName: { type: "string" },
            },
            required: ["total", "activeRole", "currentUserFullName"],
          },
        },
        required: ["data", "meta"],
      },
      VesselDetailResponse: {
        type: "object",
        properties: {
          data: { $ref: "#/components/schemas/VesselProfileDto" },
        },
        required: ["data"],
      },
      SelectOptionDto: {
        type: "object",
        properties: {
          value: { type: "integer", minimum: 1 },
          label: { type: "string" },
        },
        required: ["value", "label"],
      },
      SelectOptionsResponse: {
        type: "object",
        properties: {
          data: {
            type: "array",
            items: { $ref: "#/components/schemas/SelectOptionDto" },
          },
        },
        required: ["data"],
      },
      CaptainOptionDto: {
        type: "object",
        properties: {
          userId: { type: "integer", minimum: 1 },
          fullName: { type: "string" },
          email: { type: "string", nullable: true },
        },
        required: ["userId", "fullName", "email"],
      },
      CaptainListResponse: {
        type: "object",
        properties: {
          data: {
            type: "array",
            items: { $ref: "#/components/schemas/CaptainOptionDto" },
          },
        },
        required: ["data"],
      },
      CreateVesselRequest: {
        type: "object",
        properties: {
          ownerId: {
            type: "integer",
            minimum: 1,
            description: "ID user dengan role NELAYAN yang menjadi pemilik/nakhoda kapal.",
          },
          vesselName: { type: "string", minLength: 2, maxLength: 100 },
          homePortId: { type: "integer", minimum: 1 },
          engineHp: { type: "integer", minimum: 1, maximum: 5000 },
          boxCapacityKg: {
            type: "number",
            exclusiveMinimum: 0,
            maximum: 999999.99,
          },
          fuelConsumptionLPerKm: {
            type: "number",
            exclusiveMinimum: 0,
            maximum: 9999.99,
          },
          captainName: { type: "string", minLength: 2, maxLength: 100 },
          phoneNumber: { type: "string", maxLength: 20, nullable: true },
          address: { type: "string", maxLength: 500, nullable: true },
          gender: { type: "string", maxLength: 20, nullable: true },
          age: { type: "integer", minimum: 0, maximum: 150, nullable: true },
          nik: {
            type: "string",
            pattern: "^\\d{16}$",
            nullable: true,
          },
        },
        required: [
          "ownerId",
          "vesselName",
          "homePortId",
          "engineHp",
          "boxCapacityKg",
          "fuelConsumptionLPerKm",
        ],
      },
      UpdateVesselRequest: {
        type: "object",
        properties: {
          vesselName: { type: "string", minLength: 2, maxLength: 100 },
          homePortId: { type: "integer", minimum: 1 },
          engineHp: { type: "integer", minimum: 1, maximum: 5000 },
          boxCapacityKg: {
            type: "number",
            exclusiveMinimum: 0,
            maximum: 999999.99,
          },
          fuelConsumptionLPerKm: {
            type: "number",
            exclusiveMinimum: 0,
            maximum: 9999.99,
          },
          captainName: { type: "string", minLength: 2, maxLength: 100 },
          phoneNumber: { type: "string", maxLength: 20, nullable: true },
          address: { type: "string", maxLength: 500, nullable: true },
          gender: { type: "string", maxLength: 20, nullable: true },
          age: { type: "integer", minimum: 0, maximum: 150, nullable: true },
          nik: {
            type: "string",
            pattern: "^\\d{16}$",
            nullable: true,
          },
        },
        required: [
          "vesselName",
          "homePortId",
          "engineHp",
          "boxCapacityKg",
          "fuelConsumptionLPerKm",
        ],
      },
      DeleteVesselResponse: {
        type: "object",
        properties: {
          data: {
            type: "object",
            properties: {
              vesselId: { type: "integer" },
              deleted: { type: "boolean", enum: [true] },
            },
            required: ["vesselId", "deleted"],
          },
        },
        required: ["data"],
      },
      SwitchRoleRequest: {
        type: "object",
        properties: {
          roleCode: { $ref: "#/components/schemas/RoleCode" },
        },
        required: ["roleCode"],
      },
      SessionRoleDto: {
        type: "object",
        properties: {
          userId: { type: "integer" },
          fullName: { type: "string" },
          email: { type: "string", format: "email", nullable: true },
          isDemoAccount: { type: "boolean" },
          role: { $ref: "#/components/schemas/RoleDto" },
        },
        required: ["userId", "fullName", "email", "isDemoAccount", "role"],
      },
      SessionRoleResponse: {
        type: "object",
        properties: {
          data: { $ref: "#/components/schemas/SessionRoleDto" },
        },
        required: ["data"],
      },
      ApiErrorDetail: {
        type: "object",
        properties: {
          field: { type: "string" },
          message: { type: "string" },
        },
        required: ["message"],
      },
      TripCalculateRequest: {
        type: "object",
        required: [
          "vesselId",
          "fuelLiters",
          "iceKg",
          "departureTime",
          "durationHours",
        ],
        properties: {
          vesselId: { type: "integer", minimum: 1, example: 1 },
          fuelLiters: { type: "number", exclusiveMinimum: 0, maximum: 1000, example: 40 },
          iceKg: { type: "number", minimum: 0, maximum: 2000, example: 50 },
          departureTime: {
            type: "string",
            pattern: "^([01]\\d|2[0-3]):([0-5]\\d)$",
            example: "04:30",
          },
          durationHours: {
            type: "number",
            exclusiveMinimum: 0,
            maximum: 72,
            example: 8,
          },
          simulateStorm: { type: "boolean", default: false, example: false },
          month: { type: "integer", minimum: 1, maximum: 12, example: 12 },
        },
      },
      TripZoneEvaluation: {
        type: "object",
        required: [
          "zoneId",
          "zoneCode",
          "zoneName",
          "centerLat",
          "centerLng",
          "distanceKm",
          "targets",
          "tpiPricePerKg",
          "baseCatchKg",
          "reachable",
          "requiredFuelLiters",
          "blockedByDanger",
          "waveHeightM",
          "windSpeedKnots",
          "safetyStatus",
          "catchKg",
          "grossIncome",
          "fuelCost",
          "iceCost",
          "netProfit",
          "calibrationFactor",
          "calibrationPct",
          "completedTripsCount",
        ],
        properties: {
          zoneId: { type: "integer" },
          zoneCode: { type: "string" },
          zoneName: { type: "string" },
          centerLat: { type: "number" },
          centerLng: { type: "number" },
          distanceKm: { type: "number" },
          targets: { type: "array", items: { type: "string" } },
          tpiPricePerKg: { type: "number" },
          baseCatchKg: { type: "number" },
          reachable: { type: "boolean" },
          requiredFuelLiters: { type: "number" },
          blockedByDanger: { type: "boolean" },
          waveHeightM: { type: "number" },
          windSpeedKnots: { type: "number" },
          safetyStatus: {
            type: "string",
            enum: ["HIJAU_AMAN", "KUNING_WASPADA", "MERAH_BAHAYA"],
          },
          catchKg: { type: "number" },
          grossIncome: { type: "number" },
          fuelCost: { type: "number" },
          iceCost: { type: "number" },
          netProfit: { type: "number" },
          calibrationFactor: { type: "number" },
          calibrationPct: { type: "number" },
          completedTripsCount: { type: "integer" },
        },
      },
      TripCalculateResponse: {
        type: "object",
        required: [
          "vesselId",
          "vesselName",
          "homePortName",
          "homePortLat",
          "homePortLng",
          "fuelLiters",
          "iceKg",
          "fuelPricePerLiter",
          "icePricePerKg",
          "departureTime",
          "durationHours",
          "returnEta",
          "maxRadiusKm",
          "simulateStorm",
          "recommendedZoneId",
          "zones",
          "cached",
          "calculatedAt",
        ],
        properties: {
          vesselId: { type: "integer" },
          vesselName: { type: "string" },
          homePortName: { type: "string" },
          homePortLat: { type: "number" },
          homePortLng: { type: "number" },
          fuelLiters: { type: "number" },
          iceKg: { type: "number" },
          fuelPricePerLiter: { type: "number" },
          icePricePerKg: { type: "number" },
          departureTime: { type: "string" },
          durationHours: { type: "number" },
          returnEta: { type: "string" },
          maxRadiusKm: { type: "number" },
          simulateStorm: { type: "boolean" },
          recommendedZoneId: { type: "integer", nullable: true },
          zones: {
            type: "array",
            items: { $ref: "#/components/schemas/TripZoneEvaluation" },
          },
          cached: { type: "boolean" },
          calculatedAt: { type: "string", format: "date-time" },
        },
      },
      ApiErrorResponse: {
        type: "object",
        properties: {
          error: {
            type: "object",
            properties: {
              code: { type: "string" },
              message: { type: "string" },
              details: {
                type: "array",
                items: { $ref: "#/components/schemas/ApiErrorDetail" },
              },
            },
            required: ["code", "message"],
          },
        },
        required: ["error"],
      },
    },
    responses: {
      AuthError: {
        description: "The authentication request could not be completed.",
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                code: { type: "string" },
                message: { type: "string" },
              },
            },
          },
        },
      },
      ValidationError: {
        description: "Input tidak valid.",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ApiErrorResponse" },
            example: {
              error: {
                code: "VALIDATION_ERROR",
                message: "Input tidak valid",
                details: [
                  {
                    field: "fuelConsumptionLPerKm",
                    message: "Harus lebih besar dari 0",
                  },
                ],
              },
            },
          },
        },
      },
      UnauthorizedError: {
        description: "Belum login atau sesi kedaluwarsa.",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ApiErrorResponse" },
            example: {
              error: {
                code: "UNAUTHORIZED",
                message: "Sesi autentikasi tidak valid atau telah berakhir",
              },
            },
          },
        },
      },
      ForbiddenError: {
        description: "Tidak memiliki izin akses.",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ApiErrorResponse" },
            example: {
              error: {
                code: "FORBIDDEN",
                message: "Anda tidak memiliki izin untuk mengakses profil kapal ini",
              },
            },
          },
        },
      },
      NotFoundError: {
        description: "Resource tidak ditemukan.",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ApiErrorResponse" },
            example: {
              error: {
                code: "VESSEL_NOT_FOUND",
                message: "Profil kapal tidak ditemukan",
              },
            },
          },
        },
      },
      VesselInUseError: {
        description: "Kapal masih digunakan pada data pelayaran.",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/ApiErrorResponse" },
            example: {
              error: {
                code: "VESSEL_IN_USE",
                message:
                  "Profil kapal tidak dapat dihapus karena masih digunakan pada data pelayaran",
              },
            },
          },
        },
      },
    },
  },
} as const;
