"use client";

import Image from "next/image";
import { useActionState, useEffect, useTransition, useState } from "react";
import type { Model } from "@/lib/api";
import {
  createModelAction,
  updateModelAction,
  deleteModelAction,
  type ModelFormState,
} from "./actions";

// ── Shared input style ────────────────────────────────────────────────────────

const inputCls =
  "w-full rounded-lg border border-[#c1c1c1] px-3 py-2 text-sm text-[#222222] outline-none ring-[#e84393] focus:ring-2";

// ── Model Form (create OR edit) ───────────────────────────────────────────────

function ModelForm({ model, onClose }: { model: Model | null; onClose: () => void }) {
  const isEdit = model !== null;

  // For edit: bind the ID so the function matches (prevState, formData) => State
  const boundUpdate = updateModelAction.bind(null, model?.id ?? "");

  const [createState, createAction, createPending] = useActionState(createModelAction, {});
  const [editState, editAction, editPending] = useActionState(boundUpdate, {});

  const state: ModelFormState = isEdit ? editState : createState;
  const formAction = isEdit ? editAction : createAction;
  const pending = isEdit ? editPending : createPending;

  // Close modal when server action reports success
  useEffect(() => {
    if (state.success) onClose();
  }, [state.success, onClose]);

  const sectionTitle = "mb-1 text-xs font-semibold text-[#6a6a6a] uppercase tracking-wide";
  const labelCls = "block space-y-1";

  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state.error && (
        <div className="rounded-[12px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {state.error}
        </div>
      )}

      {/* Basic Info */}
      <div>
        <p className={sectionTitle}>ข้อมูลพื้นฐาน</p>
        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={labelCls}>
            <span className="text-sm font-medium text-[#222222]">
              ชื่อ <span className="text-red-500">*</span>
            </span>
            <input
              name="name"
              defaultValue={model?.name ?? ""}
              required
              className={inputCls}
              placeholder="เช่น นาตาลี เฉิน"
            />
          </label>
          <label className={labelCls}>
            <span className="text-sm font-medium text-[#222222]">Avatar URL</span>
            <input
              name="avatar"
              defaultValue={model?.avatar ?? ""}
              className={inputCls}
              placeholder="https://..."
            />
          </label>
          <label className={`${labelCls} sm:col-span-2`}>
            <span className="text-sm font-medium text-[#222222]">Bio</span>
            <textarea
              name="bio"
              defaultValue={model?.bio ?? ""}
              rows={3}
              className={inputCls}
              placeholder="แนะนำตัวนางแบบ..."
            />
          </label>
          <label className={labelCls}>
            <span className="text-sm font-medium text-[#222222]">Location</span>
            <input
              name="location"
              defaultValue={model?.location ?? ""}
              className={inputCls}
              placeholder="เช่น Bangkok, Thailand"
            />
          </label>
          <label className={labelCls}>
            <span className="text-sm font-medium text-[#222222]">Base City</span>
            <input
              name="baseCity"
              defaultValue={model?.baseCity ?? ""}
              className={inputCls}
              placeholder="เช่น Bangkok"
            />
          </label>
        </div>
      </div>

      {/* Numbers */}
      <div>
        <p className={sectionTitle}>ราคา &amp; ประสบการณ์</p>
        <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className={labelCls}>
            <span className="text-sm font-medium text-[#222222]">ราคา/วัน ($)</span>
            <input
              type="number"
              name="ratePerDay"
              defaultValue={model?.ratePerDay ?? 500}
              min={0}
              step={50}
              className={inputCls}
            />
          </label>
          <label className={labelCls}>
            <span className="text-sm font-medium text-[#222222]">Max ช่างภาพ</span>
            <input
              type="number"
              name="maxPhotographers"
              defaultValue={model?.maxPhotographers ?? 3}
              min={1}
              max={20}
              className={inputCls}
            />
          </label>
          <label className={labelCls}>
            <span className="text-sm font-medium text-[#222222]">Rating (0–5)</span>
            <input
              type="number"
              name="rating"
              defaultValue={model?.rating ?? 5}
              min={0}
              max={5}
              step={0.1}
              className={inputCls}
            />
          </label>
          <label className={labelCls}>
            <span className="text-sm font-medium text-[#222222]">ปีประสบการณ์</span>
            <input
              type="number"
              name="yearsExperience"
              defaultValue={model?.yearsExperience ?? 1}
              min={0}
              className={inputCls}
            />
          </label>
          <label className={labelCls}>
            <span className="text-sm font-medium text-[#222222]">Reviews count</span>
            <input
              type="number"
              name="reviewCount"
              defaultValue={model?.reviewCount ?? 0}
              min={0}
              className={inputCls}
            />
          </label>
        </div>
      </div>

      {/* Tags */}
      <div>
        <p className={sectionTitle}>Styles &amp; ภาษา</p>
        <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className={labelCls}>
            <span className="text-sm font-medium text-[#222222]">Styles (คั่นด้วย comma)</span>
            <input
              name="styles"
              defaultValue={(model?.styles ?? []).join(", ")}
              className={inputCls}
              placeholder="Lifestyle, Portrait, Travel"
            />
          </label>
          <label className={labelCls}>
            <span className="text-sm font-medium text-[#222222]">ภาษา (คั่นด้วย comma)</span>
            <input
              name="languages"
              defaultValue={(model?.languages ?? []).join(", ")}
              className={inputCls}
              placeholder="Thai, English"
            />
          </label>
        </div>
      </div>

      {/* Lookbook */}
      <div>
        <p className={sectionTitle}>Lookbook URLs (1 URL ต่อบรรทัด)</p>
        <label className={`${labelCls} mt-2`}>
          <textarea
            name="lookbook"
            defaultValue={(model?.lookbook ?? []).join("\n")}
            rows={4}
            className={inputCls}
            placeholder={"https://images.unsplash.com/photo-xxx\nhttps://..."}
          />
        </label>
      </div>

      {/* Flags */}
      <div className="flex flex-wrap gap-5">
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            name="available"
            defaultChecked={model?.available ?? true}
            className="h-4 w-4 accent-[#e84393]"
          />
          <span className="text-sm font-medium text-[#222222]">พร้อมรับงาน (Available)</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            name="topModel"
            defaultChecked={model?.topModel ?? false}
            className="h-4 w-4 accent-[#e84393]"
          />
          <span className="text-sm font-medium text-[#222222]">Top Model ⭐</span>
        </label>
      </div>

      {/* Submit */}
      <div className="flex gap-3 border-t border-[#ffe4f0] pt-4">
        <button
          type="submit"
          disabled={pending}
          className="flex-1 rounded-lg bg-[#e84393] py-2.5 text-sm font-semibold text-white transition hover:bg-[#c2185b] disabled:opacity-60"
        >
          {pending ? "กำลังบันทึก..." : isEdit ? "บันทึกการแก้ไข" : "เพิ่มโมเดล"}
        </button>
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          className="rounded-lg border border-[#c1c1c1] px-4 py-2.5 text-sm font-medium text-[#6a6a6a] transition hover:bg-[#f5f5f5] disabled:opacity-60"
        >
          ยกเลิก
        </button>
      </div>
    </form>
  );
}

// ── Modal ─────────────────────────────────────────────────────────────────────

function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 backdrop-blur-sm px-4 py-8">
      <div className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#ffe4f0] px-6 py-4">
          <h2 className="text-lg font-bold text-[#222222]">{title}</h2>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#6a6a6a] hover:bg-[#f5f5f5]"
          >
            <svg
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="max-h-[75vh] overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

// ── Delete Confirm ────────────────────────────────────────────────────────────

function DeleteConfirm({ model, onClose }: { model: Model; onClose: () => void }) {
  const [pending, startTransition] = useTransition();

  function handleDelete() {
    startTransition(async () => {
      await deleteModelAction(model.id);
      onClose();
    });
  }

  return (
    <div className="p-6 text-center">
      <div className="mb-3 text-4xl">🗑️</div>
      <h3 className="text-lg font-bold text-[#222222]">ยืนยันการลบ</h3>
      <p className="mt-2 text-sm text-[#6a6a6a]">
        คุณต้องการลบ <strong>{model.name}</strong> ออกจากระบบ?
        <br />
        การกระทำนี้ไม่สามารถย้อนกลับได้
      </p>
      <div className="mt-5 flex justify-center gap-3">
        <button
          onClick={handleDelete}
          disabled={pending}
          className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
        >
          {pending ? "กำลังลบ..." : "ลบ"}
        </button>
        <button
          onClick={onClose}
          className="rounded-lg border border-[#c1c1c1] px-5 py-2.5 text-sm font-medium text-[#6a6a6a] transition hover:bg-[#f5f5f5]"
        >
          ยกเลิก
        </button>
      </div>
    </div>
  );
}

// ── Main Manager ──────────────────────────────────────────────────────────────

type DialogState =
  | { type: "none" }
  | { type: "create" }
  | { type: "edit"; model: Model }
  | { type: "delete"; model: Model };

export default function ModelsManager({ models }: { models: Model[] }) {
  const [dialog, setDialog] = useState<DialogState>({ type: "none" });

  const close = () => setDialog({ type: "none" });

  return (
    <div>
      {/* Header */}
      <div className="mb-5 flex items-center justify-between">
        <p className="text-sm text-[#6a6a6a]">{models.length} โมเดลในระบบ</p>
        <button
          onClick={() => setDialog({ type: "create" })}
          className="inline-flex items-center gap-2 rounded-lg bg-[#e84393] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#c2185b]"
        >
          <svg
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth={2.5}
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
          </svg>
          เพิ่มโมเดลใหม่
        </button>
      </div>

      {/* Table */}
      {models.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#ffe4f0] py-16">
          <p className="mb-3 text-4xl">📷</p>
          <p className="text-sm text-[#6a6a6a]">ยังไม่มีโมเดลในระบบ</p>
          <button
            onClick={() => setDialog({ type: "create" })}
            className="mt-4 rounded-lg bg-[#e84393] px-4 py-2 text-sm font-semibold text-white"
          >
            เพิ่มโมเดลแรก
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-[16px] border border-[#ffe4f0]">
          <table className="w-full text-sm">
            <thead className="bg-[#fff0f7] text-left text-xs font-semibold text-[#6a6a6a]">
              <tr>
                {["โมเดล", "Location", "ราคา/วัน", "Slots", "Rating", "Status", "Actions"].map(
                  (h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-3">
                      {h}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ffe4f0] bg-white">
              {models.map((m) => (
                <tr key={m.id} className="hover:bg-[#fff8fb]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {m.avatar ? (
                        <Image
                          src={m.avatar}
                          alt={m.name}
                          width={36}
                          height={36}
                          className="h-9 w-9 rounded-full object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#ffe4f0] text-sm font-bold text-[#e84393]">
                          {m.name[0]}
                        </div>
                      )}
                      <div>
                        <p className="font-semibold text-[#222222]">{m.name}</p>
                        {m.topModel && (
                          <span className="text-[10px] font-semibold text-amber-600">
                            ⭐ Top Model
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-[#6a6a6a]">
                    {m.baseCity || m.location || "—"}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#222222]">${m.ratePerDay}</td>
                  <td className="px-4 py-3 text-center text-[#6a6a6a]">
                    {m.currentBookings}/{m.maxPhotographers}
                  </td>
                  <td className="px-4 py-3 text-[#6a6a6a]">
                    ⭐ {m.rating.toFixed(1)}
                    <span className="ml-1 text-xs">({m.reviewCount})</span>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        m.available
                          ? "bg-green-100 text-green-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {m.available ? "Available" : "Unavailable"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setDialog({ type: "edit", model: m })}
                        className="rounded-lg border border-[#c1c1c1] px-3 py-1.5 text-xs font-medium text-[#222222] transition hover:bg-[#f5f5f5]"
                      >
                        แก้ไข
                      </button>
                      <button
                        onClick={() => setDialog({ type: "delete", model: m })}
                        className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-600 transition hover:bg-red-100"
                      >
                        ลบ
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Dialogs */}
      {dialog.type === "create" && (
        <Modal title="เพิ่มโมเดลใหม่" onClose={close}>
          <ModelForm model={null} onClose={close} />
        </Modal>
      )}
      {dialog.type === "edit" && (
        <Modal title={`แก้ไข: ${dialog.model.name}`} onClose={close}>
          <ModelForm model={dialog.model} onClose={close} />
        </Modal>
      )}
      {dialog.type === "delete" && (
        <Modal title="ยืนยันการลบโมเดล" onClose={close}>
          <DeleteConfirm model={dialog.model} onClose={close} />
        </Modal>
      )}
    </div>
  );
}
