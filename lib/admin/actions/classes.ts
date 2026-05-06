'use server'
import { z } from 'zod'
import { FieldValue } from 'firebase-admin/firestore'
import { getAdminFromCookies } from '@/lib/admin/auth'
import { getAdminDb } from '@/lib/firebase/admin'

// ── Zod Schemas ──────────────────────────────────────────────────────────────

export const CreateClassSchema = z.object({
  title: z.string().min(1),
  schedule: z.string().min(1),
  totalSpots: z.number().int().positive(),
  spotsLeft: z.number().int().nonnegative(),
  category: z.string().optional(),
  image: z.string().optional(),
  isActive: z.boolean().default(true),
})

export const UpdateClassSchema = CreateClassSchema.partial().extend({
  id: z.string().min(1),
})

export const DeleteClassSchema = z.object({
  id: z.string().min(1),
})

// ── Types ────────────────────────────────────────────────────────────────────

import { ActionResult } from './types'

export type CreateClassInput = z.infer<typeof CreateClassSchema>
export type UpdateClassInput = z.infer<typeof UpdateClassSchema>

// ── Actions ──────────────────────────────────────────────────────────────────

export async function createClass(
  input: CreateClassInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) throw new Error('Unauthorized');

    const validated = CreateClassSchema.parse(input)
    const adminDb = getAdminDb();
    const docRef = await adminDb.collection('classes').add({
      ...validated,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    return { success: true, data: { id: docRef.id } }
  } catch (error) {
    console.error('Error creating class:', error)
    return { success: false, error: String(error) }
  }
}

export async function updateClass(
  input: UpdateClassInput
): Promise<ActionResult<void>> {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) throw new Error('Unauthorized');

    const { id, ...rest } = UpdateClassSchema.parse(input)
    if (!id) throw new Error('ID is required')
    
    const adminDb = getAdminDb();
    await adminDb.collection('classes').doc(id).update({
      ...rest,
      updatedAt: FieldValue.serverTimestamp(),
    })
    return { success: true }
  } catch (error) {
    console.error('Error updating class:', error)
    return { success: false, error: String(error) }
  }
}

export async function deleteClass(
  id: string
): Promise<ActionResult<void>> {
  try {
    const admin = await getAdminFromCookies();
    if (!admin) throw new Error('Unauthorized');

    DeleteClassSchema.parse({ id })
    const adminDb = getAdminDb();
    await adminDb.collection('classes').doc(id).delete()
    return { success: true }
  } catch (error) {
    console.error('Error deleting class:', error)
    return { success: false, error: String(error) }
  }
}
