import React, { useState } from "react";
import { LayoutGrid } from "lucide-react";
import SeatingColumnSelect from "./SeatingColumnSelect";
import {
  MAX_NUMBER_SEATING_COUNT,
  normalizeNumberSeating,
  normalizeNumberSeatingCount,
  numberSeatingKey,
  orderNumberSeats,
  swapNumberSeats,
} from "../../utils/goldenBellNumberSeating";

export default function GoldenBellNumberSeating({ roomId }) {
  const storageKey = numberSeatingKey(roomId);
  const [seating, setSeating] = useState(() => {
    try {
      return normalizeNumberSeating(JSON.parse(localStorage.getItem(storageKey)));
    } catch {
      return normalizeNumberSeating(null);
    }
  });
  const [countInput, setCountInput] = useState(() => String(seating.count));
  const [selected, setSelected] = useState(null);
  const [saveError, setSaveError] = useState(false);

  const saveSeating = (nextSeating) => {
    setSeating(nextSeating);
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextSeating));
      setSaveError(false);
    } catch {
      setSaveError(true);
    }
  };

  const commitCount = () => {
    const count = normalizeNumberSeatingCount(countInput, seating.count);
    setCountInput(String(count));
    if (count === seating.count) return;
    if (selected > count) setSelected(null);
    saveSeating({ ...seating, count, order: orderNumberSeats(count, seating.order) });
  };

  const selectSeat = (number) => {
    if (selected === null) {
      setSelected(number);
      return;
    }
    const order = swapNumberSeats(seating.order, selected, number);
    if (order !== seating.order) saveSeating({ ...seating, order });
    setSelected(null);
  };

  return (
    <aside className="min-w-0 self-start rounded-lg border border-gray-200 bg-white p-4">
      <div className="flex items-center gap-2">
        <LayoutGrid size={18} className="text-yellow-700" aria-hidden="true" />
        <h2 className="font-semibold text-gray-900">Sơ đồ số thứ tự</h2>
      </div>
      <p className="mt-2 text-sm text-gray-600">Bấm hai số để đổi chỗ.</p>
      <div className="my-4 flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm font-semibold text-gray-800">
          Số thí sinh
          <input
            type="number"
            min={1}
            max={MAX_NUMBER_SEATING_COUNT}
            value={countInput}
            onChange={(event) => setCountInput(event.target.value)}
            onBlur={commitCount}
            onKeyDown={(event) => { if (event.key === "Enter") event.currentTarget.blur(); }}
            className="w-24 rounded-lg border border-gray-300 px-3 py-2.5"
          />
        </label>
        <SeatingColumnSelect
          value={seating.columns}
          onChange={(columns) => saveSeating({ ...seating, columns })}
        />
      </div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${seating.columns}, minmax(0, 1fr))` }}>
        {seating.order.map((number) => (
          <button
            key={number}
            type="button"
            aria-pressed={selected === number}
            onClick={() => selectSeat(number)}
            className={`min-w-0 rounded-lg border py-2 text-xs font-semibold tabular-nums ${selected === number ? "border-green-600 bg-green-50 ring-2 ring-green-400" : "border-gray-200 hover:bg-gray-50"}`}
          >
            {number}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => {
          saveSeating({ ...seating, order: orderNumberSeats(seating.count) });
          setSelected(null);
        }}
        className="mt-4 rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
      >
        Đặt lại thứ tự
      </button>
      {saveError && <p role="alert" className="mt-2 text-sm text-red-600">Không lưu được sơ đồ trên trình duyệt này.</p>}
    </aside>
  );
}
