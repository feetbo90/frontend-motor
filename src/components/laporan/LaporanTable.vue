<template>
  <div class="container">
    <div class="header-actions">
      <h2>Laporan Satuan Pengukuran</h2>
      <div class="download-buttons">
        <button
          class="btn-download"
          :disabled="loading || excelDataByEntity.length < 1"
          @click="downloadExcelWithStyle"
        >
          <i class="fas fa-file-excel"></i>
          Download Excel
        </button>
      </div>
    </div>

    <div class="filter-info-section">
      <h3>Filter Laporan</h3>
      <p class="range-info">
        <i class="fas fa-info-circle"></i>
        Tahun, bulan, dan satuan kerja diambil dari filter di sidebar. Pastikan ketiga filter sudah
        dipilih agar data laporan tampil.
      </p>
    </div>

    <div v-if="showLoading" class="loading">Loading...</div>
    <div v-else-if="apiData.entityIds.length < 1" class="empty-container">
      <img src="/images/empty.png" alt="Empty State" width="400" height="400" />
      <p class="empty">Data satuan pengukuran tidak ditemukan!</p>
    </div>
    <div v-else>
      <div v-for="entity in apiData.entityIds" :key="entity.id" class="entity-section">
        <h3 class="entity-title">{{ entity.name }}</h3>

        <!-- Tabel laporan: No, Uraian, kolom bulan + R mengikuti visibleMonthEnds (selectedMonth atau 1–12) -->
        <div class="table-section">
          <div class="table-wrapper">
            <table class="data-table laporan-bulanan">
              <thead>
                <tr>
                  <th class="col-no" rowspan="2">No.</th>
                  <th class="col-uraian" rowspan="2">Uraian</th>
                  <th class="col-year-value" :colspan="visibleMonthEnds.length * 2">
                    Tahun {{ selectedYear || "" }}
                  </th>
                  <th class="col-jumlah" rowspan="2">Jumlah</th>
                </tr>
                <tr>
                  <template v-for="m in visibleMonthEnds" :key="m">
                    <th class="col-bulan">{{ MONTH_NAMES[m - 1] }}</th>
                    <th class="col-r">R{{ m }}</th>
                  </template>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(row, uraianIndex) in getVisibleUraianRows(entity.type)"
                  :key="row.no"
                >
                  <td class="col-no">{{ uraianIndex + 1 }}</td>
                  <td class="col-uraian">{{ row.uraian }}</td>
                  <template v-for="monthEnd in visibleMonthEnds" :key="monthEnd">
                    <td class="col-bulan">
                      <template
                        v-if="
                          row.config && 'type' in row.config && row.config.type === 'unit_count'
                        "
                      >
                        {{ getUnitCount(ratesRatiosData) }}
                      </template>
                      <template v-else-if="row.config && 'key' in row.config">
                        {{
                          formatNumber(
                            getMonthlyValueByKey(
                              ratesRatiosData,
                              entity.name,
                              monthEnd,
                              row.config.key,
                              row.config.monthField,
                            ),
                          )
                        }}
                      </template>
                      <template v-else></template>
                    </td>
                    <td class="col-r">
                      {{
                        getRKey(row.config) != null && getRFieldForMonth(row.config, monthEnd)
                          ? formatNumber(
                              getMonthlyValueByKey(
                                ratesRatiosData,
                                entity.name,
                                monthEnd,
                                getRKey(row.config)!,
                                getRFieldForMonth(row.config, monthEnd)!,
                              ),
                            )
                          : " "
                      }}
                    </td>
                  </template>
                  <td class="col-jumlah">{{ getUraianRowRSum(entity.name, row) }}</td>
                </tr>
                <!-- Subheader: Tingkat Produksi -->
                <tr>
                  <td class="col-no">No.</td>
                  <td class="col-uraian subheader">Tingkat Produksi</td>
                  <template v-for="monthEnd in visibleMonthEnds" :key="'h-' + monthEnd">
                    <td class="col-bulan"></td>
                    <td class="col-r"></td>
                  </template>
                  <td class="col-jumlah"></td>
                </tr>
                <tr
                  v-for="(row, tingkatIndex) in getVisibleTingkatProduksiRows(entity.type)"
                  :key="'tp-' + row.no"
                >
                  <td class="col-no">{{ tingkatIndex + 1 }}</td>
                  <td class="col-uraian">{{ row.uraian }}</td>
                  <template v-for="monthEnd in visibleMonthEnds" :key="monthEnd">
                    <td class="col-bulan">-</td>
                    <td class="col-r">
                      {{
                        row.config
                          ? formatNumber(
                              getMonthlyValueByKey(
                                ratesRatiosData,
                                entity.name,
                                monthEnd,
                                row.config.key,
                                row.config.rField,
                              ),
                            )
                          : ""
                      }}
                    </td>
                  </template>
                  <td class="col-jumlah">
                    <!-- {{ row.config ? getTingkatRowRSum(entity.name, row) : "—" }} -->
                  </td>
                </tr>
                <!-- Subheader: Ratio Produksi -->
                <tr>
                  <td class="col-no">No</td>
                  <td class="col-uraian subheader">Ratio Produksi</td>
                  <template v-for="monthEnd in visibleMonthEnds" :key="'rp-h-' + monthEnd">
                    <td class="col-bulan"></td>
                    <td class="col-r"></td>
                  </template>
                  <td class="col-jumlah"></td>
                </tr>
                <tr
                  v-for="(row, ratioIndex) in getVisibleRatioProduksiRows(entity.type)"
                  :key="'rp-' + row.no"
                >
                  <td class="col-no">{{ ratioIndex + 1 }}</td>
                  <td class="col-uraian">{{ row.uraian }}</td>
                  <template v-for="monthEnd in visibleMonthEnds" :key="monthEnd">
                    <td class="col-r">
                      {{
                        row.config
                          ? formatPercentage(
                              Number(
                                getMonthlyValueByKey(
                                  ratesRatiosData,
                                  entity.name,
                                  monthEnd,
                                  row.config.key,
                                  row.config.rField,
                                ),
                              ),
                            )
                          : ""
                      }}
                    </td>
                    <td class="col-bulan">-</td>
                  </template>
                  <td class="col-jumlah">
                    {{ row.config ? getRatioProduksiJumlah(entity.name, row) : "" }}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
        <!-- Ratio Tables -->
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRole } from "@/composables/useRole";
import { getProductRatesRatios } from "@/services/productRateService";
import { useAuthStore } from "@/stores/auth";
import {
  formatNumber,
  formatPercentage,
  isGlobalLoading,
  selectedMonth,
  selectedYear,
} from "@/stores/globalState";
import type {
  ProductRateData,
  ProductRatesRatiosData,
} from "@/types/productRate";
import type { RateOrRatioKey } from "@/utils/productRateMapper";
import {
  getMonthlyValueByKey,
  getUnitCount,
  isPusatRatesRatiosResponse,
  mapPusatRatesRatiosToProductRateData,
  mapRatesRatiosToProductRateData,
  normalizePusatRatesRatiosResponse,
} from "@/utils/productRateMapper";
import { computed, onMounted, ref, watch } from "vue";
import ExcelJS from "exceljs";

const authStore = useAuthStore();
const { hasRole } = useRole();
const apiData = ref<ProductRateData>({
  success: false,
  entity_id: "",
  entityIds: [],
  rate_satu: {},
  rate_dua: {},
  rate_tiga: {},
  rate_empat: {},
  rate_lima: {},
  rate_enam: {},
  rate_tujuh: {},
});

const loading = ref(false);

// Hanya tampilkan loading ketika belum ada data sama sekali
const showLoading = computed(() => loading.value && apiData.value.entityIds.length < 1);

/** Raw response rates-ratios untuk tabel bulanan (pembiayaan_bulan_ini dll per month_end) */
const ratesRatiosData = ref<ProductRatesRatiosData | null>(null);

const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

/** Bulan yang ditampilkan di tabel: 1..selectedMonth jika ada filter bulan, otherwise 1..12 */
const visibleMonthEnds = computed(() => {
  const m = selectedMonth.value;
  if (m === "" || m === undefined || m === null) {
    return Array.from({ length: 12 }, (_, i) => i + 1);
  }
  const n = typeof m === "string" ? Number(m) : m;
  if (Number.isNaN(n) || n < 1) return [1];
  const max = Math.min(Math.floor(n), 12);
  return Array.from({ length: max }, (_, i) => i + 1);
});

/** Maks indeks R mengikuti visibleMonthEnds (selectedMonth), cap 12 karena API punya _r1.._r12 */
const rMax = computed(() => {
  const arr = visibleMonthEnds.value;
  const maxMonth = arr.length ? arr[arr.length - 1] : 12;
  return Math.min(maxMonth, 12);
});

/** Kolom untuk export Excel: No., Uraian, lalu tiap bulan (nama bulan + R1, R2, ...), Jumlah */
const excelColumns = computed(() => {
  const cols: string[] = ["No.", "Uraian"];
  visibleMonthEnds.value.forEach((m) => {
    cols.push(MONTH_NAMES[m - 1]);
    cols.push(`R${m}`);
  });
  cols.push("Jumlah");
  return cols;
});

/** Nama file export Excel */
const excelFileName = computed(
  () =>
    `Laporan_Satuan_Pengukuran_${selectedYear.value || "All"}_${selectedMonth.value || "All"}.xlsx`,
);

/** Per entity: judul + baris data. Export: judul di atas, lalu header (No., Uraian, Januari, R1...), lalu data */
type EntityExportBlock = { title: string; rows: Record<string, string | number>[] };

const excelDataByEntity = computed(() => {
  const blocks: EntityExportBlock[] = [];
  const months = visibleMonthEnds.value;
  const cols = excelColumns.value;
  const dataSource = ratesRatiosData.value;

  if (!dataSource || !apiData.value.entityIds?.length) return blocks;

  const makeRow = (cells: (string | number)[]): Record<string, string | number> => {
    const row: Record<string, string | number> = {};
    cols.forEach((col, i) => {
      row[col] = cells[i] ?? "";
    });
    return row;
  };

  apiData.value.entityIds.forEach((entity) => {
    const entityName = String(entity.name);
    const title = `${entityName} (${entity.type})`;
    const rows: Record<string, string | number>[] = [];

    // URAIAN_ROWS
    getVisibleUraianRows(entity.type).forEach((row, index) => {
      const cells: (string | number)[] = [index + 1, row.uraian];
      months.forEach((monthEnd) => {
        if (row.config && "type" in row.config && row.config.type === "unit_count") {
          cells.push(getUnitCount(dataSource));
        } else if (row.config && "key" in row.config) {
          const val = getMonthlyValueByKey(
            dataSource,
            entityName,
            monthEnd,
            row.config.key,
            row.config.monthField,
          );
          cells.push(formatNumber(val));
        } else {
          cells.push("");
        }
        const rKey = getRKey(row.config);
        const rField = getRFieldForMonth(row.config, monthEnd);
        if (rKey != null && rField) {
          const v = getMonthlyValueByKey(dataSource, entityName, monthEnd, rKey, rField);
          cells.push(formatNumber(v));
        } else {
          cells.push("");
        }
      });
      cells.push(getUraianRowRSum(entityName, row));
      rows.push(makeRow(cells));
    });

    // Subheader: Tingkat Produksi
    const subhead1: (string | number)[] = ["", "Tingkat Produksi"];
    for (let i = 2; i < cols.length; i++) subhead1.push("");
    rows.push(makeRow(subhead1));

    getVisibleTingkatProduksiRows(entity.type).forEach((row, index) => {
      const cells: (string | number)[] = [index + 1, row.uraian];
      months.forEach((monthEnd) => {
        cells.push("");
        const val = getMonthlyValueByKey(
          dataSource,
          entityName,
          monthEnd,
          row.config.key,
          row.config.rField,
        );
        cells.push(formatNumber(val));
      });
      cells.push(getTingkatRowRSum(entityName, row));
      rows.push(makeRow(cells));
    });

    // Subheader: Ratio Produksi
    const subhead2: (string | number)[] = ["", "Ratio Produksi"];
    for (let i = 2; i < cols.length; i++) subhead2.push("");
    rows.push(makeRow(subhead2));

    getVisibleRatioProduksiRows(entity.type).forEach((row, index) => {
      const cells: (string | number)[] = [index + 1, row.uraian];
      months.forEach((monthEnd) => {
        const val = getMonthlyValueByKey(
          dataSource,
          entityName,
          monthEnd,
          row.config.key,
          row.config.rField,
        );
        // Persentase di kolom bulan, kolom R diisi tanda "-"
        cells.push(formatPercentage(Number(val)));
        cells.push("");
      });
      cells.push(getRatioProduksiJumlah(entityName, row));
      rows.push(makeRow(cells));
    });

    blocks.push({ title, rows });
  });

  return blocks;
});

/** Export Excel: tiap entity = judul di atas, lalu header (No., Uraian, Januari, R1...), lalu data. Kolom nilai rata kanan. */
async function downloadExcelWithStyle() {
  const blocks = excelDataByEntity.value;
  const cols = excelColumns.value;
  if (!blocks.length || !cols.length) return;

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet("Laporan Satuan Pengukuran", { views: [{ state: "normal" }] });

  const thinBorder = {
    top: { style: "thin" as const },
    left: { style: "thin" as const },
    bottom: { style: "thin" as const },
    right: { style: "thin" as const },
  };

  const applyBorderToRow = (rowNumber: number) => {
    for (let c = 1; c <= cols.length; c++) {
      const cell = ws.getCell(rowNumber, c);
      cell.border = thinBorder;
    }
  };

  const applyDataRowAlignment = (row: {
    eachCell: (cb: (cell: unknown, colNumber: number) => void) => void;
  }) => {
    row.eachCell((cell: unknown, colNumber: number) => {
      const c = cell as { alignment?: { horizontal?: string } };
      if (colNumber >= 3) {
        c.alignment = { horizontal: "right" };
      } else if (colNumber === 1) {
        c.alignment = { horizontal: "center" };
      }
    });
  };

  const yearLabel = `Tahun ${selectedYear.value || ""}`;

  blocks.forEach((block) => {
    // 1. Baris judul entity (di atas header), colspan 2 (No. + Uraian)
    const titleRowValues = cols.map((_, i) => (i === 0 ? block.title : ""));
    const titleRow = ws.addRow(titleRowValues);
    titleRow.font = { bold: true };
    ws.mergeCells(titleRow.number, 1, titleRow.number, 2);
    applyBorderToRow(titleRow.number);

    // 2a. Baris header pertama: No., Uraian, Tahun YYYY (merge kolom bulan), Jumlah
    const header1Values: (string | number)[] = ["No.", "Uraian", yearLabel];
    for (let i = 3; i < cols.length - 1; i++) header1Values.push("");
    header1Values.push("Jumlah");
    const headerRow1 = ws.addRow(header1Values);
    headerRow1.font = { bold: true };
    if (cols.length > 4) {
      ws.mergeCells(headerRow1.number, 3, headerRow1.number, cols.length - 1);
    }
    applyBorderToRow(headerRow1.number);
    ws.getCell(headerRow1.number, 1).alignment = { horizontal: "left" };
    ws.getCell(headerRow1.number, 2).alignment = { horizontal: "left" };
    ws.getCell(headerRow1.number, 3).alignment = { horizontal: "center" };
    ws.getCell(headerRow1.number, cols.length).alignment = { horizontal: "center" };

    // 2b. Baris header kedua: kosong di No./Uraian/Jumlah, lalu Januari, R1, ...
    const header2Values: (string | number)[] = ["", ""];
    for (let i = 2; i < cols.length - 1; i++) header2Values.push(cols[i]);
    header2Values.push("");
    const headerRow2 = ws.addRow(header2Values);
    headerRow2.font = { bold: true };
    cols.forEach((_, colIndex) => {
      const cell = ws.getCell(headerRow2.number, colIndex + 1);
      cell.alignment = { horizontal: colIndex >= 2 ? "right" : "left" };
      cell.border = thinBorder;
    });

    // Merge vertikal (rowspan 2): No., Uraian, dan Jumlah
    ws.mergeCells(headerRow1.number, 1, headerRow2.number, 1);
    ws.mergeCells(headerRow1.number, 2, headerRow2.number, 2);
    ws.mergeCells(headerRow1.number, cols.length, headerRow2.number, cols.length);
    [1, 2, cols.length].forEach((col) => {
      const cell = ws.getCell(headerRow1.number, col);
      const align = { ...(cell.alignment || {}), vertical: "middle" as const };
      cell.alignment = align;
    });

    // 3. Baris data (subheader Tingkat Produksi & Ratio Produksi: colspan 2 + bold)
    block.rows.forEach((rowObj) => {
      const rowValues = cols.map((col) => rowObj[col] ?? "");
      const uraianVal = rowObj["Uraian"];
      if (uraianVal === "Tingkat Produksi" || uraianVal === "Ratio Produksi") {
        // Teks harus di kolom pertama agar tampil setelah merge (Excel pakai nilai sel kiri-atas)
        rowValues[0] = uraianVal;
      }
      const row = ws.addRow(rowValues);
      if (uraianVal === "Tingkat Produksi" || uraianVal === "Ratio Produksi") {
        row.font = { bold: true };
        ws.mergeCells(row.number, 1, row.number, 2);
      } else {
        applyDataRowAlignment(row);
      }
      applyBorderToRow(row.number);
    });

    // 4. Satu baris kosong antar entity (diberi border juga)
    const blankRow = ws.addRow(cols.map(() => ""));
    applyBorderToRow(blankRow.number);
  });

  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = excelFileName.value;
  a.click();
  URL.revokeObjectURL(url);
}

type RowConfig =
  | { key: RateOrRatioKey; monthField: string; rFieldBase?: string }
  | { type: "unit_count"; rKey?: RateOrRatioKey; rFieldBase?: string };

/** Field untuk kolom R(monthEnd): rFieldBase + min(monthEnd, rMax) */
function getRFieldForMonth(config: RowConfig | undefined, monthEnd: number): string | undefined {
  if (!config || !("rFieldBase" in config) || !config.rFieldBase) return undefined;
  return config.rFieldBase + String(Math.min(monthEnd, rMax.value));
}

type UraianRow = {
  no: number;
  uraian: string;
  config?: RowConfig;
  skipJumlah?: boolean;
  jumlahFromLastMonth?: boolean;
  /** Kolom Jumlah dari field API (bukan diambil dari bulan terakhir yang tampil) */
  jumlahField?: string;
  /** Sembunyikan untuk tipe entitas di entityIds (mis. UNIT) */
  hideForEntityTypes?: string[];
};

function filterRowsByEntityType<T extends { hideForEntityTypes?: string[] }>(
  rows: T[],
  entityType: string,
): T[] {
  const normalizedType = entityType?.toUpperCase() ?? "";
  return rows.filter((row) => {
    if (!row.hideForEntityTypes?.length) return true;
    return !row.hideForEntityTypes.some((t) => t.toUpperCase() === normalizedType);
  });
}

function getVisibleUraianRows(entityType: string): UraianRow[] {
  return filterRowsByEntityType(URAIAN_ROWS, entityType);
}

type RatioProduksiJumlahFormula = { numerator: number; denominator: number };

type RatioProduksiRow = {
  no: number;
  uraian: string;
  config: TingkatProduksiConfig;
  jumlahFormula: RatioProduksiJumlahFormula;
  hideForEntityTypes?: string[];
};

function getVisibleRatioProduksiRows(entityType: string): RatioProduksiRow[] {
  return filterRowsByEntityType(RATIO_PRODUKSI_ROWS, entityType);
}

/** Nilai bulan terakhir yang tampil (untuk saldo akhir dll., bukan dijumlahkan) */
function getUraianRowLastMonthNumeric(entityName: string, uraianNo: number): number {
  const row = URAIAN_ROWS.find((r) => r.no === uraianNo);
  if (!row?.config || !("key" in row.config)) return 0;
  const data = ratesRatiosData.value;
  const months = visibleMonthEnds.value;
  const lastMonth = months[months.length - 1];
  if (!data || !lastMonth) return 0;
  const v = getMonthlyValueByKey(
    data,
    entityName,
    lastMonth,
    row.config.key,
    row.config.monthField,
  );
  return typeof v === "number" && !Number.isNaN(v) ? v : 0;
}

/** Jumlah dari field khusus API (mis. jumlah_cadangan_piutang) — bulan terakhir yang tampil */
function getUraianRowJumlahFromField(entityName: string, row: UraianRow): number {
  if (!row.jumlahField || !row.config || !("key" in row.config)) return 0;
  const data = ratesRatiosData.value;
  const months = visibleMonthEnds.value;
  const lastMonth = months[months.length - 1];
  if (!data || !lastMonth) return 0;
  const v = getMonthlyValueByKey(
    data,
    entityName,
    lastMonth,
    row.config.key,
    row.jumlahField,
  );
  return typeof v === "number" && !Number.isNaN(v) ? v : 0;
}

/** Total nilai kolom bulan untuk baris Uraian (dipakai hitung Jumlah & rumus ratio) */
function getUraianRowJumlahNumeric(entityName: string, uraianNo: number): number {
  const row = URAIAN_ROWS.find((r) => r.no === uraianNo);
  if (!row?.config) return 0;
  if (row.jumlahField) return getUraianRowJumlahFromField(entityName, row);
  if (row.jumlahFromLastMonth) return getUraianRowLastMonthNumeric(entityName, uraianNo);
  const data = ratesRatiosData.value;
  if (!data) return 0;
  let sum = 0;
  for (const monthEnd of visibleMonthEnds.value) {
    if ("type" in row.config && row.config.type === "unit_count") {
      sum += getUnitCount(data);
    } else if ("key" in row.config) {
      const vMonth = getMonthlyValueByKey(
        data,
        entityName,
        monthEnd,
        row.config.key,
        row.config.monthField,
      );
      if (typeof vMonth === "number" && !Number.isNaN(vMonth)) sum += vMonth;
    }
  }
  return sum;
}

/** Jumlah nilai kolom bulan (Januari, Februari, ...) untuk baris Uraian */
function getUraianRowRSum(entityName: string, row: UraianRow): string {
  if (row.jumlahField) {
    return formatNumber(getUraianRowJumlahFromField(entityName, row));
  }
  if (row.jumlahFromLastMonth) {
    return formatNumber(getUraianRowLastMonthNumeric(entityName, row.no));
  }
  if (row.skipJumlah) return "";
  return formatNumber(getUraianRowJumlahNumeric(entityName, row.no));
}

/** Jumlah nilai R untuk baris Tingkat Produksi */
function getTingkatRowRSum(entityName: string, row: { config: TingkatProduksiConfig }): string {
  const data = ratesRatiosData.value;
  if (!data) return "";
  let sum = 0;
  for (const monthEnd of visibleMonthEnds.value) {
    const v = getMonthlyValueByKey(data, entityName, monthEnd, row.config.key, row.config.rField);
    if (typeof v === "number" && !Number.isNaN(v)) sum += v;
  }
  return formatNumber(sum);
}

/** Jumlah Ratio Produksi = jumlah uraian pembilang / jumlah uraian penyebut (format persen) */
function getRatioProduksiJumlah(entityName: string, row: RatioProduksiRow): string {
  const { numerator, denominator } = row.jumlahFormula;
  const num = getUraianRowJumlahNumeric(entityName, numerator);
  const den = getUraianRowJumlahNumeric(entityName, denominator);
  if (!den) return formatPercentage(0);
  const ratioPercent = (num / den) * 100;
  if (!Number.isFinite(ratioPercent)) return formatPercentage(0);
  return formatPercentage(ratioPercent);
}

/** 20 baris uraian sesuai gambar laporan. Kolom R1–R12 pakai average_*_r1 … average_*_r12. */
const URAIAN_ROWS: UraianRow[] = [
  {
    no: 1,
    uraian: "Pembiayaan",
    config: {
      key: "rate_satu",
      monthField: "pembiayaan_bulan_ini",
      rFieldBase: "average_unit_pembiayaan_r",
    },
  },
  {
    no: 2,
    uraian: "Penjualan",
    config: {
      key: "rate_dua",
      monthField: "penjualan_bulan_ini",
      rFieldBase: "average_penjualan_r",
    },
  },
  {
    no: 3,
    uraian: "Unit Penjualan",
    config: {
      key: "rate_dua",
      monthField: "unit_penjualan_bulan_ini",
      rFieldBase: "average_unit_penjualan_r",
    },
  },
  {
    no: 4,
    uraian: "Pendapatan Mark Up",
    config: { key: "rate_empat", monthField: "markup_bulan_ini", rFieldBase: "average_markup_r" },
  },
  {
    no: 5,
    uraian: "Pendapatan Adminitrasi",
    config: {
      key: "rate_satu",
      monthField: "pendapatan_administrasi",
      rFieldBase: "average_pendapatan_administrasi_r",
    },
  },
  {
    no: 6,
    uraian: "Pendapatan Bunga",
    config: {
      key: "ratio_empat",
      monthField: "realisasi_bunga_bulan_ini",
      rFieldBase: "average_realisasi_bunga_r",
    },
  },
  {
    no: 7,
    uraian: "Pendapatan Denda",
    config: {
      key: "rate_satu",
      monthField: "pendapatan_denda",
      rFieldBase: "average_pendapatan_denda_r",
    },
  },
  {
    no: 8,
    uraian: "Pendapatan Lain lain",
    config: {
      key: "ratio_tujuh",
      monthField: "jumlah_pendapatan_lain_bulan_ini",
      rFieldBase: "average_jumlah_pendapatan_lain_r",
    },
  },
  {
    no: 9,
    uraian: "Jumlah Pendapatan",
    config: {
      key: "ratio_tujuh",
      monthField: "jumlah_pendapatan_bulan_ini",
      rFieldBase: "average_jumlah_pendapatan_r",
    },
  },
  {
    no: 10,
    uraian: "Karyawan",
    skipJumlah: true,
    config: {
      key: "rate_lima",
      monthField: "karyawan_bulan_ini",
      rFieldBase: "average_karyawan_r",
    },
  },
  {
    no: 11,
    uraian: "Gaji Karyawan",
    config: { key: "rate_lima", monthField: "gaji_bulan_ini", rFieldBase: "average_gaji_r" },
  },
  {
    no: 12,
    uraian: "Biaya Operasional",
    config: {
      key: "rate_enam",
      monthField: "operasional_bulan_ini",
      rFieldBase: "average_operasional_r",
    },
  },
  {
    no: 13,
    uraian: "Penyusutan Inventaris",
    config: {
      key: "rate_delapan",
      monthField: "penyusutan_bulan_ini",
      rFieldBase: "average_penyusutan_r",
    },
  },
  {
    no: 14,
    uraian: "Satuan Kerja",
    hideForEntityTypes: ["UNIT"],
    skipJumlah: true,
    config: { key: "rate_delapan", monthField: "total_satuan_kerja", rFieldBase: "average_satuan_kerja_r" },
  },
  {
    no: 15,
    uraian: "Cad. Penghapusan Piutang",
    hideForEntityTypes: ["UNIT"],
    jumlahField: "jumlah_cadangan_piutang",
    config: {
      key: "rate_sembilan",
      monthField: "beban_gabungan_bulan_ini",
      rFieldBase: "average_beban_gabungan_r",
    },
  },
  {
    no: 16,
    uraian: "Cad. Penghapusan Stock",
    hideForEntityTypes: ["UNIT"],
    jumlahField: "jumlah_cadangan_stock",
    config: {
      key: "rate_sembilan",
      monthField: "cadangan_stock_bulan_ini",
      rFieldBase: "average_cadangan_stock_r",
    },
  },
  {
    no: 17,
    uraian: "Laba/Rugi",
    hideForEntityTypes: ["UNIT"],
    config: {
      key: "rate_sepuluh",
      monthField: "kumulatif_bulan_ini",
      rFieldBase: "average_kumulatif_r",
    },
  },
  {
    no: 18,
    uraian: "Realisasi Pokok",
    config: {
      key: "ratio_satu",
      monthField: "realisasi_pokok_bulan_ini",
      rFieldBase: "average_realisasi_pokok_r",
    },
  },
  {
    no: 19,
    uraian: "Kenaikan/T Macet",
    config: {
      key: "ratio_dua",
      monthField: "kenaikan_macet_lama",
      rFieldBase: "average_macet_lama_r",
    },
  },
  {
    no: 20,
    uraian: "Saldo Pokok Piutang Akhir",
    skipJumlah: true,
    jumlahFromLastMonth: true,
    config: {
      key: "ratio_empat",
      monthField: "saldo_akhir_bulan_ini",
      //rFieldBase: "average_saldo_akhir_r",
    },
  },
];

/** Config Tingkat Produksi: hanya isi kolom R1–R12 (key + rField) */
type TingkatProduksiConfig = { key: RateOrRatioKey; rField: string };

type TingkatProduksiRow = {
  no: number;
  uraian: string;
  config: TingkatProduksiConfig;
  hideForEntityTypes?: string[];
};

function getVisibleTingkatProduksiRows(entityType: string): TingkatProduksiRow[] {
  return filterRowsByEntityType(TINGKAT_PRODUKSI_ROWS, entityType);
}

/** 12 baris Tingkat Produksi sesuai gambar laporan */
const TINGKAT_PRODUKSI_ROWS: TingkatProduksiRow[] = [
  {
    no: 1,
    uraian: "Rata-rata Pembiayaan / Unit Penjualan",
    config: { key: "rate_satu", rField: "pembiayaan_per_unit_penjualan" },
  },
  {
    no: 2,
    uraian: "Rata-rata Penjualan / Unit Penjualan",
    config: { key: "rate_dua", rField: "penjualan_per_unit_penjualan" },
  },
  {
    no: 3,
    uraian: "Rata-rata Penjualan / Karyawan",
    config: { key: "rate_tiga", rField: "penjualan_per_karyawan" },
  },
  {
    no: 4,
    uraian: "Rata-rata Mark up / Karyawan",
    config: { key: "rate_empat", rField: "markup_per_karyawan" },
  },
  {
    no: 5,
    uraian: "Rata-rata Gaji / Karyawan",
    config: { key: "rate_lima", rField: "gaji_per_karyawan" },
  },
  {
    no: 6,
    uraian: "Rata-rata Biaya Operasional / Karyawan",
    config: { key: "rate_enam", rField: "operasional_per_karyawan" },
  },
  {
    no: 7,
    uraian: "Rata-rata Penyusutan Inventaris / Karyawan",
    config: { key: "rate_tujuh", rField: "penyusutan_per_karyawan" },
  },
  {
    no: 8,
    uraian: "Rata-rata Penyusutan Inventaris / Satuan Kerja",
    hideForEntityTypes: ["UNIT"],
    config: { key: "rate_delapan", rField: "penyusutan_per_satuan_kerja" },
  },
  {
    no: 9,
    uraian: "Rata-rata Cad. Penghapusan Piutang",
    hideForEntityTypes: ["UNIT"],
    config: { key: "rate_sembilan", rField: "beban_gabungan_per_satuan_kerja" },
  },
  {
    no: 10,
    uraian: "Rata-rata Cad. Penghapusan Stock",
    hideForEntityTypes: ["UNIT"],
    config: { key: "rate_sembilan", rField: "cadangan_stock_per_satuan_kerja" },
  },
  {
    no: 11,
    uraian: "Rata-rata Laba/rugi nett / Satuan Kerja",
    hideForEntityTypes: ["UNIT"],
    config: { key: "rate_sepuluh", rField: "kumulatif_per_satuan_kerja" },
  },
  {
    no: 12,
    uraian: "Rata-rata Laba/rugi nett / Karyawan",
    hideForEntityTypes: ["UNIT"],
    config: { key: "rate_sebelas", rField: "kumulatif_per_karyawan" },
  },
];

/** 12 baris Ratio Produksi (hanya kolom R1–R12, nilai sebagai persentase) */
/** Kolom Jumlah = jumlah uraian pembilang / jumlah uraian penyebut (no. baris Uraian) */
const RATIO_PRODUKSI_ROWS: RatioProduksiRow[] = [
  {
    no: 1,
    uraian: "Ratio Pembiayaan / Realisasi Pokok",
    config: { key: "ratio_satu", rField: "pembiayaan_per_realisasi_pokok" },
    jumlahFormula: { numerator: 1, denominator: 18 },
  },
  {
    no: 2,
    uraian: "Ratio Kn /T macet / Pembiayaan",
    config: { key: "ratio_dua", rField: "rasio_kemacetan_pembiayaan" },
    jumlahFormula: { numerator: 19, denominator: 1 },
  },
  {
    no: 3,
    uraian: "Ratio Mark up / Pembiayaan",
    config: { key: "ratio_tiga", rField: "rasio_markup" },
    jumlahFormula: { numerator: 4, denominator: 1 },
  },
  {
    no: 4,
    uraian: "Ratio Pendapatan Bunga / So. Piutang Pokok Akhir",
    config: { key: "ratio_empat", rField: "rasio_realisasi_bunga_per_total_piutang" },
    jumlahFormula: { numerator: 6, denominator: 20 },
  },
  {
    no: 5,
    uraian: "Ratio Mark up / Jumlah Pendapatan",
    config: { key: "ratio_lima", rField: "rasio_markup_per_jumlah_pendapatan" },
    jumlahFormula: { numerator: 4, denominator: 9 },
  },
  {
    no: 6,
    uraian: "Ratio Pendapatan Bunga / Jumlah Pendapatan",
    config: { key: "ratio_enam", rField: "rasio_pendapatan_bunga_per_jumlah_pendapatan" },
    jumlahFormula: { numerator: 6, denominator: 9 },
  },
  {
    no: 7,
    uraian: "Ratio Pendapatan Lainnya / Jumlah Pendapatan",
    config: { key: "ratio_tujuh", rField: "rasio_pendapatan_lainnya_per_jumlah_pendapatan" },
    jumlahFormula: { numerator: 8, denominator: 9 },
  },
  {
    no: 8,
    uraian: "Ratio Gaji / Pendapatan",
    config: { key: "ratio_delapan", rField: "rasio_gaji_per_pendapatan" },
    jumlahFormula: { numerator: 11, denominator: 9 },
  },
  {
    no: 9,
    uraian: "Ratio Biaya Operasional / Pendapatan",
    config: { key: "ratio_sembilan", rField: "rasio_operasional_per_pendapatan" },
    jumlahFormula: { numerator: 12, denominator: 9 },
  },
  {
    no: 10,
    uraian: "Ratio Biaya Penyusutan inventaris / Pendapatan",
    config: { key: "ratio_sepuluh", rField: "rasio_penyusutan_per_pendapatan" },
    jumlahFormula: { numerator: 13, denominator: 9 },
  },
  {
    no: 11,
    uraian: "Ratio Biaya Cad. Penghapusan Piutang / Jumlah Pendapatan",
    hideForEntityTypes: ["UNIT"],
    config: { key: "ratio_sebelas", rField: "rasio_cadangan_per_pendapatan" },
    jumlahFormula: { numerator: 15, denominator: 9 },
  },
  {
    no: 12,
    uraian: "Ratio Biaya Cad. Penghapusan Stock / Jumlah Pendapatan",
    hideForEntityTypes: ["UNIT"],
    config: { key: "ratio_sebelas", rField: "rasio_cadangan_stock_per_pendapatan" },
    jumlahFormula: { numerator: 16, denominator: 9 },
  },
];

/** Key untuk kolom R: config.key atau config.rKey (unit_count) */
function getRKey(config: RowConfig | undefined): RateOrRatioKey | undefined {
  if (!config) return undefined;
  if ("rFieldBase" in config && config.rFieldBase) {
    if ("key" in config) return config.key;
    if ("rKey" in config) return config.rKey;
  }
  return undefined;
}

const fetchRateList = async (year: number | undefined, month: number | undefined) => {
  try {
    loading.value = true;
    const branchId = authStore.user?.value?.entity_id;
    const response = await getProductRatesRatios({
      year,
      month,
      branch_id: branchId,
    });
    if (response.success) {
      if (hasRole("PUSAT") && isPusatRatesRatiosResponse(response)) {
        ratesRatiosData.value = normalizePusatRatesRatiosResponse(response, {
          includeChildren: false,
        });
        apiData.value = mapPusatRatesRatiosToProductRateData(response, {
          includeChildren: false,
        });
      } else {
        apiData.value = mapRatesRatiosToProductRateData(response as ProductRatesRatiosData);
        ratesRatiosData.value = response as ProductRatesRatiosData;
      }
    } else {
      ratesRatiosData.value = null;
    }
  } catch (err) {
    console.error(err);
    ratesRatiosData.value = null;
  } finally {
    loading.value = false;
    isGlobalLoading.value = false;
  }
};

const runFetchRatesIfPeriodSelected = () => {
  const year = selectedYear.value !== "" ? Number(selectedYear.value) : undefined;
  const month = selectedMonth.value !== "" ? Number(selectedMonth.value) : undefined;
  if (!year || !month) return;
  // CABANG/UNIT: butuh entity_id user (bukan filter sidebar)
  if (!hasRole("PUSAT")) {
    const eid = authStore.user?.value?.entity_id;
    if (eid === undefined || eid === null) return;
  }
  isGlobalLoading.value = true;
  fetchRateList(year, month);
};

watch([selectedYear, selectedMonth], runFetchRatesIfPeriodSelected);

onMounted(() => {
  if (!authStore.user?.value) return;
  runFetchRatesIfPeriodSelected();
});
</script>

<style scoped>
.container {
  width: 100%;
  min-width: 0;
  margin: 0 auto;
  padding: 20px;
}

.header-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.header-actions h2 {
  font-size: 1.875rem;
  font-weight: bold;
  margin: 0;
}

.filter-info-section {
  background: white;
  padding: 24px;
  border-radius: 8px;
  margin-bottom: 24px;
  box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
}

.filter-info-section h3 {
  margin-bottom: 12px;
  font-size: 1.25rem;
  font-weight: 600;
  color: #111827;
}

.filter-info-section .range-info {
  margin: 0;
  padding: 12px;
  background-color: #eff6ff;
  border-left: 4px solid #3b82f6;
  border-radius: 4px;
  font-size: 0.875rem;
  color: #1e40af;
  display: flex;
  align-items: center;
  gap: 8px;
}

.filter-info-section .range-info i {
  font-size: 1rem;
}

.download-buttons {
  display: flex;
  gap: 12px;
  align-items: center;
}

.btn-download-pdf {
  background-color: #dc2626;
}
.btn-download-pdf:hover:not(:disabled) {
  background-color: #b91c1c;
}

.btn-download {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 20px;
  background-color: #53ab20;
  color: white;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 14px;
  font-weight: 500;
  transition: background-color 0.2s;
}

.btn-download:hover:not(:disabled) {
  background-color: #b91c1c;
}

.btn-download:disabled {
  background-color: #9ca3af;
  cursor: not-allowed;
}

.loading {
  text-align: center;
  padding: 80px 0;
  color: #6b7280;
  font-weight: 500;
}

.empty-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
  color: #6b7280;
}

.entity-section {
  min-width: 0;
  margin-bottom: 40px;
  padding: 20px;
  background-color: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.entity-title {
  font-size: 1.5rem;
  font-weight: bold;
  margin-bottom: 20px;
  color: #111827;
  border-bottom: 2px solid #e5e7eb;
  padding-bottom: 10px;
}

.table-section {
  margin-top: 20px;
  min-width: 0;
  width: 100%;
  max-width: 100%;
  overflow: hidden;
}

.section-title {
  font-size: 1.25rem;
  font-weight: 600;
  margin-bottom: 16px;
  color: #374151;
}

.table-wrapper {
  margin-bottom: 24px;
  width: 100%;
  max-width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.table-title {
  font-size: 1rem;
  font-weight: 600;
  margin-bottom: 8px;
  color: #4b5563;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  margin-bottom: 16px;
}

.laporan-bulanan {
  min-width: max-content;
}

.data-table th,
.data-table td {
  border: 1px solid #ddd;
  padding: 12px 16px;
  text-align: left;
}

.data-table thead th {
  background-color: #f9fafb;
  color: #374151;
  font-weight: 600;
  text-align: left;
}

.data-table tbody td {
  text-align: right;
}

.data-table tbody td:first-child {
  text-align: left;
}

.data-table tbody tr:hover {
  background-color: #f3f4f6;
}

.data-table .empty {
  text-align: center;
  color: #6b7280;
  font-style: italic;
}

/* Tabel laporan bulanan: No, Uraian, Jan–Des + horizontal scroll, kolom pertama fixed */
.laporan-bulanan .col-no {
  width: 48px;
  min-width: 48px;
  text-align: center;
  position: sticky;
  left: 0;
  z-index: 2;
  background: #f9fafb;
}
.laporan-bulanan .col-uraian {
  min-width: 180px;
  text-align: left;
  position: sticky;
  left: 48px;
  z-index: 2;
  background: #f9fafb;
  /* Shadow di tepi kanan kolom Uraian (inset = tidak terpotong overflow) */
  box-shadow: inset -10px 0 16px -4px rgba(0, 0, 0, 0.15);
  border-right: 1px solid rgba(0, 0, 0, 0.08);
}
.laporan-bulanan tbody td.col-no {
  text-align: center;
  background: #fff;
  z-index: 2;
}
.laporan-bulanan tbody td.col-uraian {
  text-align: left;
  background: #fff;
  z-index: 2;
  box-shadow: inset -10px 0 16px -4px rgba(0, 0, 0, 0.15);
  border-right: 1px solid rgba(0, 0, 0, 0.08);
}
.laporan-bulanan thead th.col-no {
  z-index: 3;
}
.laporan-bulanan thead th.col-uraian {
  z-index: 3;
  text-align: center;
}
.laporan-bulanan .col-year-value {
  text-align: center;
}
.laporan-bulanan tbody tr:hover td.col-no,
.laporan-bulanan tbody tr:hover td.col-uraian {
  background: #f3f4f6;
}
.laporan-bulanan tbody td.subheader {
  font-weight: 600;
  background: #f3f4f6 !important;
}
.laporan-bulanan .col-bulan {
  min-width: 100px;
  text-align: right;
}
.laporan-bulanan .col-r {
  min-width: 72px;
  text-align: right;
}
.laporan-bulanan .col-jumlah {
  min-width: 90px;
  text-align: right;
}

@media (max-width: 768px) {
  .container {
    padding: 0;
  }

  .header-actions {
    flex-wrap: wrap;
    gap: 12px;
  }

  .header-actions h2 {
    font-size: 1.375rem;
  }

  .filter-info-section,
  .entity-section {
    padding: 16px;
  }

  .laporan-bulanan th,
  .laporan-bulanan td {
    padding: 8px;
    font-size: 0.8125rem;
  }

  /* Hanya Uraian yang menempel dan dibuat sempit, supaya kolom angka tetap terlihat saat digeser */
  .laporan-bulanan .col-no {
    position: static;
    width: 36px;
    min-width: 36px;
  }

  .laporan-bulanan .col-uraian {
    left: -1px; /* menutup celah 1px dari border-collapse */
    width: 120px;
    min-width: 120px;
    max-width: 120px;
    white-space: normal;
  }
}
</style>
