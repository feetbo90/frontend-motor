<template>
  <section class="pusat-account">
    <div class="heading">
      <h2>Tambah Akun PUSAT</h2>
      <p>Akun PUSAT bisa melihat data semua cabang dan unit. Buat hanya untuk admin.</p>
    </div>

    <form class="form" autocomplete="off" @submit.prevent="submit">
      <FormField id="pusat-name" v-model="form.name" label="Nama" autocomplete="off" :error="errors.name" />
      <FormField
        id="pusat-email"
        v-model="form.email"
        label="Email"
        type="email"
        autocomplete="off"
        :error="errors.email"
      />
      <FormField
        id="pusat-password"
        v-model="form.password"
        label="Password"
        type="password"
        autocomplete="new-password"
        placeholder="Minimal 6 karakter"
        :error="errors.password"
      />
      <FormField
        id="pusat-confirm"
        v-model="form.confirm"
        label="Ulangi Password"
        type="password"
        autocomplete="new-password"
        :error="errors.confirm"
      />
      <button class="btn btn-primary" type="submit" :disabled="isSaving">
        <i class="fas" :class="isSaving ? 'fa-spinner fa-spin' : 'fa-user-plus'"></i>
        {{ isSaving ? 'Menyimpan...' : 'Tambah Akun' }}
      </button>
    </form>
  </section>
</template>

<script setup lang="ts">
import FormField from '@/components/FormField.vue'
import { isAxiosError } from '@/composables/useAxios'
import { useNotification } from '@/composables/useNotification'
import { createPusatAccount } from '@/services/userManagementService'
import { reactive, ref, watch } from 'vue'

const emit = defineEmits<{ created: [] }>()

const { notifySuccess, notifyError } = useNotification()
const emptyForm = () => ({ name: '', email: '', password: '', confirm: '' })
const form = reactive(emptyForm())
const errors = reactive(emptyForm())
const isSaving = ref(false)
const hasSubmitted = ref(false)

function validate(): boolean {
  errors.name = form.name.trim() ? '' : 'Nama wajib diisi.'
  errors.email = /^\S+@\S+\.\S+$/.test(form.email.trim()) ? '' : 'Format email tidak valid.'
  errors.password = form.password.length >= 6 ? '' : 'Password minimal 6 karakter.'
  errors.confirm = form.confirm === form.password ? '' : 'Password tidak sama.'
  return !Object.values(errors).some(Boolean)
}

// Setelah dicoba simpan, pesan error mengikuti isian yang diperbaiki.
watch(form, () => {
  if (hasSubmitted.value) validate()
})

async function submit(): Promise<void> {
  hasSubmitted.value = true
  if (isSaving.value || !validate()) return
  isSaving.value = true
  try {
    const email = form.email.trim()
    await createPusatAccount({ name: form.name.trim(), email, password: form.password })
    notifySuccess({ title: 'Information', msg: `Akun PUSAT ${email} berhasil dibuat.` })
    hasSubmitted.value = false
    Object.assign(form, emptyForm())
    emit('created')
  } catch (error: unknown) {
    const message = isAxiosError(error) ? error.response?.data?.message : undefined
    notifyError({ title: 'Error Message', msg: message ?? 'Gagal membuat akun PUSAT.' })
  } finally {
    isSaving.value = false
  }
}
</script>

<style scoped>
.pusat-account {
  margin-top: 1rem;
  padding: 1rem;
  background: #fff;
  border: 1px solid var(--gray-200);
  border-radius: 8px;
  box-shadow: var(--shadow);
}

.heading {
  margin-bottom: 1rem;
}

.heading h2 {
  margin: 0;
  color: var(--gray-900);
  font-size: 1.125rem;
}

.heading p {
  margin: 0.25rem 0 0;
  color: var(--gray-500);
  font-size: 0.85rem;
}

.form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
  gap: 1rem;
  align-items: start;
}

.form .btn {
  grid-column: 1 / -1;
  justify-self: start;
}
</style>
