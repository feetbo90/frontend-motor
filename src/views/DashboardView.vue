<template>
  <div class="section-content">
    <div class="content-card dashboard-onboarding">
      <section class="welcome-hero">
        <div class="welcome-hero__icon">
          <i class="fas fa-motorcycle"></i>
        </div>
        <div class="welcome-hero__text">
          <p class="welcome-hero__eyebrow">Selamat datang di PANDU</p>
          <h1 class="welcome-hero__title">Halo,</h1>
          <p class="welcome-hero__subtitle">
            Sistem pengukuran kinerja untuk entitas
            <span class="role-badge">{{ roleLabel }}</span>.
            Mulai dari menu di bawah atau navigasi samping sesuai hak akses Anda.
          </p>
        </div>
      </section>

      <section v-if="periodLabel" class="period-banner">
        <i class="fas fa-calendar-alt"></i>
        <span>Periode aktif: <strong>{{ periodLabel }}</strong></span>
      </section>
      <section v-else class="period-banner period-banner--hint">
        <i class="fas fa-info-circle"></i>
        <span>
          Atur <strong>tahun</strong> dan <strong>bulan</strong> di panel filter sidebar
          sebelum mengisi data atau membuka laporan.
        </span>
      </section>

      <section v-if="quickLinks.length" class="quick-links">
        <h2 class="section-heading">Menu cepat</h2>
        <div class="quick-links__grid">
          <router-link
            v-for="link in quickLinks"
            :key="link.path"
            :to="link.path"
            class="quick-link-card"
          >
            <span class="quick-link-card__icon" :class="link.colorClass">
              <i :class="link.icon"></i>
            </span>
            <span class="quick-link-card__content">
              <span class="quick-link-card__title">{{ link.title }}</span>
              <span class="quick-link-card__desc">{{ link.description }}</span>
            </span>
            <i class="fas fa-arrow-right quick-link-card__arrow"></i>
          </router-link>
        </div>
      </section>

      <section class="help-footer">
        <i class="fas fa-life-ring"></i>
        <p>
          Butuh bantuan? Hubungi administrator sistem atau gunakan menu
          <strong>Impor / Export</strong> jika tersedia untuk sinkronisasi data.
        </p>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRole } from "@/composables/useRole";
import { useDate } from "@/composables/useDate";
import { getRouteAllowedRoles } from "@/router";
import { useAuthStore } from "@/stores/auth";
import { selectedMonth, selectedYear } from "@/stores/globalState";
import { computed } from "vue";

const authStore = useAuthStore();
const { hasRole } = useRole();
const { monthOptions } = useDate();

type QuickLink = {
  path: string;
  title: string;
  description: string;
  icon: string;
  colorClass: string;
};

const QUICK_LINK_DEFS: QuickLink[] = [
  {
    path: "/komponen-produksi",
    title: "Komponen Produksi",
    description: "Input penjualan, pendapatan, dan piutang unit",
    icon: "fas fa-industry",
    colorClass: "quick-link-card__icon--primary",
  },
  {
    path: "/komponen-beban",
    title: "Komponen Beban",
    description: "Kelola beban operasional cabang",
    icon: "fas fa-credit-card",
    colorClass: "quick-link-card__icon--danger",
  },
  {
    path: "/laba-rugi",
    title: "Laba / Rugi",
    description: "Laporan laba rugi dan surplus devisit",
    icon: "fas fa-chart-pie",
    colorClass: "quick-link-card__icon--success",
  },
  {
    path: "/cadangan-nilai-sisa",
    title: "Cadangan & Nilai Sisa",
    description: "Penyusutan dan cadangan aset",
    icon: "fas fa-piggy-bank",
    colorClass: "quick-link-card__icon--warning",
  },
  {
    path: "/sumber-daya",
    title: "Sumber Daya",
    description: "Data karyawan dan sumber daya",
    icon: "fas fa-users",
    colorClass: "quick-link-card__icon--info",
  },
  {
    path: "/kas-keuangan",
    title: "Kas & Keuangan",
    description: "Arus kas dan posisi keuangan",
    icon: "fas fa-wallet",
    colorClass: "quick-link-card__icon--primary",
  },
  {
    path: "/satuan-pengukuran",
    title: "Satuan Pengukuran",
    description: "Input rate dan ratio kinerja",
    icon: "fas fa-ruler-combined",
    colorClass: "quick-link-card__icon--info",
  },
  {
    path: "/laporan",
    title: "Laporan",
    description: "Ringkasan satuan pengukuran",
    icon: "fas fa-file-alt",
    colorClass: "quick-link-card__icon--success",
  },
  {
    path: "/import",
    title: "Impor",
    description: "Unggah data dari file",
    icon: "fas fa-file-import",
    colorClass: "quick-link-card__icon--warning",
  },
  {
    path: "/export",
    title: "Export",
    description: "Unduh data untuk arsip",
    icon: "fas fa-file-export",
    colorClass: "quick-link-card__icon--primary",
  },
  {
    path: "/password",
    title: "Password",
    description: "Ganti password user cabang dan unit",
    icon: "fas fa-key",
    colorClass: "quick-link-card__icon--warning",
  },
];

const ROLE_LABELS: Record<string, string> = {
  UNIT: "Unit",
  CABANG: "Cabang",
  PUSAT: "Pusat",
};

const roleLabel = computed(() => {
  const type = authStore.user.value?.entity_type;
  return type ? (ROLE_LABELS[type] ?? type) : "—";
});

const periodLabel = computed(() => {
  const year = selectedYear.value;
  const month = selectedMonth.value;
  if (year === "" || year === undefined || year === null) return "";
  const monthNum = typeof month === "string" ? Number(month) : month;
  const monthName =
    month !== "" && month !== undefined && month !== null && !Number.isNaN(monthNum)
      ? monthOptions.find((m) => m.value === monthNum)?.label
      : null;
  return monthName ? `${monthName} ${year}` : String(year);
});

function canAccessRoute(path: string): boolean {
  const allowedRoles = getRouteAllowedRoles(path);
  if (!allowedRoles) return false;
  return allowedRoles.some((role) => hasRole(role));
}

const quickLinks = computed(() =>
  QUICK_LINK_DEFS.filter((link) => canAccessRoute(link.path)),
);
</script>

<style scoped>
.dashboard-onboarding {
  max-width: 960px;
  margin-inline: auto;
  animation: fade-in 0.4s ease-out;
}

@keyframes fade-in {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.welcome-hero {
  display: flex;
  align-items: flex-start;
  gap: 1.5rem;
  padding: 2rem;
  background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 55%, #60a5fa 100%);
  border-radius: 16px;
  color: #fff;
  box-shadow: 0 12px 40px rgba(30, 58, 138, 0.25);
}

.welcome-hero__icon {
  flex-shrink: 0;
  width: 72px;
  height: 72px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(255, 255, 255, 0.15);
  border-radius: 16px;
  font-size: 2rem;
  backdrop-filter: blur(4px);
}

.welcome-hero__eyebrow {
  margin: 0 0 0.35rem;
  font-size: 0.8125rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  opacity: 0.9;
}

.welcome-hero__title {
  margin: 0 0 0.75rem;
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1.25;
}

.welcome-hero__subtitle {
  margin: 0;
  font-size: 1rem;
  line-height: 1.6;
  opacity: 0.95;
  max-width: 36rem;
}

.role-badge {
  display: inline-block;
  margin-left: 0.25rem;
  padding: 0.15rem 0.6rem;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 999px;
  font-weight: 600;
  font-size: 0.875rem;
}

.period-banner {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 1.5rem;
  padding: 1rem 1.25rem;
  background: #f0f9ff;
  border: 1px solid #bae6fd;
  border-radius: 10px;
  color: #0c4a6e;
  font-size: 0.9375rem;
}

.period-banner--hint {
  background: #fffbeb;
  border-color: #fde68a;
  color: #92400e;
}

.period-banner i {
  font-size: 1.125rem;
  opacity: 0.85;
}

.section-heading {
  margin: 0 0 1rem;
  font-size: 1.0625rem;
  font-weight: 600;
  color: #1e293b;
}

.onboarding-steps {
  margin-top: 2.5rem;
}

.steps-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.steps-list li {
  display: flex;
  align-items: flex-start;
  gap: 1rem;
  padding: 1.25rem 1.5rem;
  background: #fff;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}

.step-number {
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #3b82f6;
  color: #fff;
  font-weight: 700;
  font-size: 0.875rem;
  border-radius: 50%;
}

.step-body h3 {
  margin: 0 0 0.35rem;
  font-size: 1rem;
  font-weight: 600;
  color: #1e293b;
}

.step-body p {
  margin: 0;
  font-size: 0.875rem;
  color: #64748b;
  line-height: 1.5;
}

.quick-links {
  margin-top: 2.5rem;
}

.quick-links__grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 1rem;
}

.quick-link-card {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.25rem;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 12px;
  text-decoration: none;
  color: inherit;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.quick-link-card:hover {
  border-color: #93c5fd;
  box-shadow: 0 8px 24px rgba(59, 130, 246, 0.12);
  transform: translateY(-2px);
}

.quick-link-card__icon {
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  color: #fff;
  font-size: 1.125rem;
}

.quick-link-card__icon--primary {
  background: linear-gradient(135deg, #3b82f6, #1d4ed8);
}
.quick-link-card__icon--success {
  background: linear-gradient(135deg, #10b981, #059669);
}
.quick-link-card__icon--warning {
  background: linear-gradient(135deg, #f59e0b, #d97706);
}
.quick-link-card__icon--danger {
  background: linear-gradient(135deg, #ef4444, #dc2626);
}
.quick-link-card__icon--info {
  background: linear-gradient(135deg, #8b5cf6, #7c3aed);
}

.quick-link-card__content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.quick-link-card__title {
  font-weight: 600;
  font-size: 0.9375rem;
  color: #1e293b;
}

.quick-link-card__desc {
  font-size: 0.75rem;
  color: #94a3b8;
  line-height: 1.4;
}

.quick-link-card__arrow {
  flex-shrink: 0;
  color: #cbd5e1;
  font-size: 0.875rem;
  transition:
    color 0.2s ease,
    transform 0.2s ease;
}

.quick-link-card:hover .quick-link-card__arrow {
  color: #3b82f6;
  transform: translateX(3px);
}

.help-footer {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  margin-top: 2.5rem;
  padding: 1.25rem 1.5rem;
  background: #f8fafc;
  border-radius: 10px;
  border: 1px dashed #cbd5e1;
}

.help-footer i {
  color: #64748b;
  margin-top: 0.15rem;
}

.help-footer p {
  margin: 0;
  font-size: 0.875rem;
  color: #64748b;
  line-height: 1.55;
}

/* margin-inline: auto di atas menghapus jarak tepi begitu layar lebih sempit dari 960px + sidebar */
@media (max-width: 1300px) {
  .dashboard-onboarding {
    margin-inline: 1rem;
  }
}

@media (max-width: 640px) {
  .welcome-hero {
    flex-direction: column;
    padding: 1.5rem;
  }

  .welcome-hero__title {
    font-size: 1.375rem;
  }
}
</style>
