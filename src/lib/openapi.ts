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
