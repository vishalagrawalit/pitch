"use client";

import { Button, Card, CardBody, Checkbox, Chip, Link as HeroLink } from "@heroui/react";
import {
  Bookmark,
  Check,
  ExternalLink,
  Globe,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Star,
} from "lucide-react";

import type { SerpAPILead } from "@/lib/leads";

interface LeadCardProps {
  lead: SerpAPILead;
  isSaved?: boolean;
  isSelectable?: boolean;
  isSelected?: boolean;
  onSelect?: (selected: boolean) => void;
  onSave?: () => void;
  onCreatePitch?: () => void;
  isSaving?: boolean;
  isCreatingPitch?: boolean;
}

export function LeadCard({
  lead,
  isSaved = false,
  isSelectable = false,
  isSelected = false,
  onSelect,
  onSave,
  onCreatePitch,
  isSaving = false,
  isCreatingPitch = false,
}: LeadCardProps) {
  return (
    <Card className="glass-panel h-full rounded-[28px] border-white/60">
      <CardBody className="gap-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {isSelectable ? (
              <Checkbox
                isSelected={isSelected}
                onValueChange={onSelect}
                aria-label={`select ${lead.business_name}`}
              />
            ) : null}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-[family-name:var(--font-space-grotesk)] text-lg font-semibold">
                  {lead.business_name}
                </h3>
                {isSaved ? (
                  <Chip color="success" size="sm" startContent={<Check className="h-3.5 w-3.5" />} variant="flat">
                    saved
                  </Chip>
                ) : null}
              </div>
              {lead.category ? (
                <Chip size="sm" variant="bordered" className="mt-2">
                  {lead.category}
                </Chip>
              ) : null}
            </div>
          </div>

          {lead.rating ? (
            <Chip size="sm" variant="flat" startContent={<Star className="h-3.5 w-3.5" />}>
              {lead.rating.toFixed(1)}
            </Chip>
          ) : null}
        </div>

        <div className="space-y-2 text-sm text-foreground-600">
          {lead.website_url ? (
            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-foreground-400" />
              <HeroLink href={lead.website_url} isExternal size="sm">
                {lead.website_url.replace(/^https?:\/\//, "").split("/")[0]}
              </HeroLink>
            </div>
          ) : null}
          {lead.email ? (
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-foreground-400" />
              <span>{lead.email}</span>
            </div>
          ) : null}
          {lead.phone ? (
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-foreground-400" />
              <span>{lead.phone}</span>
            </div>
          ) : null}
          {lead.address || lead.city ? (
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-foreground-400" />
              <span>{lead.city || lead.address}</span>
            </div>
          ) : null}
        </div>

        <div className="mt-auto flex flex-wrap gap-2">
          {!isSaved && onSave ? (
            <Button
              color="primary"
              variant="flat"
              size="sm"
              radius="full"
              onPress={onSave}
              isDisabled={isSaving}
              startContent={isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Bookmark className="h-4 w-4" />}
            >
              save
            </Button>
          ) : null}

          {onCreatePitch ? (
            <Button
              color="secondary"
              variant="flat"
              size="sm"
              radius="full"
              onPress={onCreatePitch}
              isDisabled={isCreatingPitch}
              startContent={isCreatingPitch ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            >
              create pitch
            </Button>
          ) : null}

          {lead.google_maps_url ? (
            <Button
              as={HeroLink}
              href={lead.google_maps_url}
              isExternal
              size="sm"
              radius="full"
              variant="light"
              startContent={<ExternalLink className="h-4 w-4" />}
            >
              maps
            </Button>
          ) : null}
        </div>
      </CardBody>
    </Card>
  );
}
