"use client";

import { Button, Select, SelectItem } from "@heroui/react";
import type { Selection } from "@heroui/react";
import { X } from "lucide-react";

import type { LeadFilters, LeadSort } from "@/lib/leads";

interface LeadFiltersProps {
  filters: LeadFilters;
  onFiltersChange: (filters: LeadFilters) => void;
  sort: LeadSort;
  onSortChange: (sort: LeadSort) => void;
  cities: string[];
  categories: string[];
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
    <div className="flex flex-col gap-3 lg:flex-row lg:flex-wrap">
      <Select
        aria-label="filter by status"
        className="max-w-xs"
        selectedKeys={[filters.status ?? "all"]}
        onSelectionChange={(value) => {
          const next = getSelectionValue(value);
          onFiltersChange({ ...filters, status: next === "all" ? null : (next as LeadFilters["status"]) });
        }}
      >
        <SelectItem key="all">all status</SelectItem>
        <SelectItem key="new">new</SelectItem>
        <SelectItem key="pitched">pitched</SelectItem>
        <SelectItem key="converted">converted</SelectItem>
      </Select>

      {cities.length ? (
        <Select
          aria-label="filter by city"
          className="max-w-xs"
          items={cityItems}
          selectedKeys={[filters.city ?? "all"]}
          onSelectionChange={(value) => {
            const next = getSelectionValue(value);
            onFiltersChange({ ...filters, city: next === "all" ? null : next });
          }}
        >
          {(city) => <SelectItem key={city.value}>{city.label}</SelectItem>}
        </Select>
      ) : null}

      {categories.length ? (
        <Select
          aria-label="filter by category"
          className="max-w-xs"
          items={categoryItems}
          selectedKeys={[filters.category ?? "all"]}
          onSelectionChange={(value) => {
            const next = getSelectionValue(value);
            onFiltersChange({ ...filters, category: next === "all" ? null : next });
          }}
        >
          {(category) => <SelectItem key={category.value}>{category.label}</SelectItem>}
        </Select>
      ) : null}

      <Select
        aria-label="sort leads"
        className="max-w-xs"
        selectedKeys={[`${sort.field}-${sort.direction}`]}
        onSelectionChange={(value) => {
          const [field, direction] = getSelectionValue(value).split("-") as [
            LeadSort["field"],
            LeadSort["direction"],
          ];
          onSortChange({ field, direction });
        }}
      >
        <SelectItem key="created_at-desc">newest first</SelectItem>
        <SelectItem key="created_at-asc">oldest first</SelectItem>
        <SelectItem key="rating-desc">highest rated</SelectItem>
        <SelectItem key="rating-asc">lowest rated</SelectItem>
        <SelectItem key="business_name-asc">name a-z</SelectItem>
        <SelectItem key="business_name-desc">name z-a</SelectItem>
      </Select>

      {hasFilters ? (
        <Button
          radius="full"
          variant="light"
          startContent={<X className="h-4 w-4" />}
          onPress={() => onFiltersChange({})}
        >
          clear
        </Button>
      ) : null}
    </div>
  );
}
