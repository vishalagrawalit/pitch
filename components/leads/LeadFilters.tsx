"use client";

import { Select, SelectItem } from "@heroui/react";
import type { Selection } from "@heroui/react";
import { ChevronDown, X } from "lucide-react";

import { PitchButton } from "@/components/ui/button";
import type { LeadFilters, LeadSort } from "@/lib/leads";

interface LeadFiltersProps {
  filters: LeadFilters;
  onFiltersChange: (filters: LeadFilters) => void;
  sort: LeadSort;
  onSortChange: (sort: LeadSort) => void;
  cities: string[];
  categories: string[];
}

const filterSelectClasses = {
  base: "w-full",
  trigger:
    "h-14 border-slate-200 bg-white/88 pl-5 pr-12 shadow-none data-[hover=true]:border-slate-300",
  value: "pr-4 text-[rgba(10,15,26,0.92)]",
  selectorIcon: "absolute right-4 text-[rgba(10,15,26,0.62)]",
  popoverContent: "border border-slate-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.12)]",
  listboxWrapper: "bg-white",
};

type FilterOption = {
  value: string;
  label: string;
};

function FilterSelect({
  ariaLabel,
  selectedKey,
  onSelectionChange,
  items,
}: {
  ariaLabel: string;
  selectedKey: string;
  onSelectionChange: (value: Selection) => void;
  items: FilterOption[];
}) {
  return (
    <Select
      aria-label={ariaLabel}
      className="w-full"
      variant="bordered"
      radius="lg"
      disallowEmptySelection
      classNames={filterSelectClasses}
      selectorIcon={<ChevronDown className="h-4 w-4" />}
      items={items}
      selectedKeys={[selectedKey]}
      onSelectionChange={onSelectionChange}
    >
      {(item) => <SelectItem key={item.value}>{item.label}</SelectItem>}
    </Select>
  );
}

function getSelectionValue(selection: Selection) {
  return Array.from(selection)[0]?.toString() ?? "all";
}

export function LeadFiltersBar({
  filters,
  onFiltersChange,
  sort,
  onSortChange,
  cities,
  categories,
}: LeadFiltersProps) {
  const hasFilters = filters.status || filters.city || filters.category;
  const cityItems = [{ value: "all", label: "all cities" }, ...cities.map((city) => ({ value: city, label: city }))];
  const categoryItems = [
    { value: "all", label: "all categories" },
    ...categories.map((category) => ({ value: category, label: category })),
  ];

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      <FilterSelect
        ariaLabel="filter by status"
        selectedKey={filters.status ?? "all"}
        items={[
          { value: "all", label: "all status" },
          { value: "new", label: "new" },
          { value: "draft", label: "draft" },
          { value: "pitched", label: "pitched" },
          { value: "converted", label: "converted" },
        ]}
        onSelectionChange={(value) => {
          const next = getSelectionValue(value);
          onFiltersChange({ ...filters, status: next === "all" ? null : (next as LeadFilters["status"]) });
        }}
      />

      {cities.length ? (
        <FilterSelect
          ariaLabel="filter by city"
          selectedKey={filters.city ?? "all"}
          items={cityItems}
          onSelectionChange={(value) => {
            const next = getSelectionValue(value);
            onFiltersChange({ ...filters, city: next === "all" ? null : next });
          }}
        />
      ) : null}

      {categories.length ? (
        <FilterSelect
          ariaLabel="filter by category"
          selectedKey={filters.category ?? "all"}
          items={categoryItems}
          onSelectionChange={(value) => {
            const next = getSelectionValue(value);
            onFiltersChange({ ...filters, category: next === "all" ? null : next });
          }}
        />
      ) : null}

      <FilterSelect
        ariaLabel="sort leads"
        selectedKey={`${sort.field}-${sort.direction}`}
        items={[
          { value: "updated_at-desc", label: "recently updated" },
          { value: "updated_at-asc", label: "least recently updated" },
        ]}
        onSelectionChange={(value) => {
          const [field, direction] = getSelectionValue(value).split("-") as [
            LeadSort["field"],
            LeadSort["direction"],
          ];
          onSortChange({ field, direction });
        }}
      />

      {hasFilters ? (
        <PitchButton
          className="xl:justify-self-start"
          radius="full"
          variant="light"
          startContent={<X className="h-4 w-4" />}
          onPress={() => onFiltersChange({})}
        >
          clear
        </PitchButton>
      ) : null}
    </div>
  );
}
