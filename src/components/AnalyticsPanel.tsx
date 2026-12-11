import {
  Alert,
  Box,
  Card,
  LinearProgress,
  Skeleton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { LineChart } from "@mui/x-charts/LineChart";
import { useState } from "react";
import {
  type BreakdownKind,
  breakdownLabel,
  hasKnownCountry,
  share,
} from "../lib/analytics";
import { errorMessage } from "../lib/api";
import { useAnalytics } from "../lib/queries";
import type { BreakdownEntry } from "../lib/types";

function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <Card sx={{ p: 2 }}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="h5">{value}</Typography>
      {hint && (
        <Typography variant="caption" color="text.secondary">
          {hint}
        </Typography>
      )}
    </Card>
  );
}

const BREAKDOWNS: { kind: BreakdownKind; title: string }[] = [
  { kind: "referrers", title: "Top referrers" },
  { kind: "devices", title: "Devices" },
  { kind: "countries", title: "Countries" },
];

/** One breakdown list: label, views and a bar showing the share. */
function Breakdown({
  kind,
  title,
  entries,
}: {
  kind: BreakdownKind;
  title: string;
  entries: BreakdownEntry[];
}) {
  const total = entries.reduce((sum, e) => sum + e.count, 0);
  return (
    <Box component="section" aria-label={title} sx={{ minWidth: 0 }}>
      <Typography variant="subtitle2" sx={{ mb: 1 }}>
        {title}
      </Typography>
      {entries.length === 0 ? (
        <Typography variant="body2" color="text.secondary">
          No data yet.
        </Typography>
      ) : (
        <Stack spacing={1}>
          {entries.map((e) => (
            <div key={e.key} data-testid="breakdown-row">
              <Stack
                direction="row"
                spacing={1}
                sx={{ justifyContent: "space-between", mb: 0.25 }}
              >
                <Typography
                  variant="body2"
                  noWrap
                  sx={{ minWidth: 0 }}
                  title={e.key}
                >
                  {breakdownLabel(kind, e.key)}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ flexShrink: 0 }}
                  title={`${share(e.count, total)} of views`}
                >
                  {e.count.toLocaleString()}
                </Typography>
              </Stack>
              <LinearProgress
                variant="determinate"
                value={(e.count / total) * 100}
                sx={{ height: 4, borderRadius: 2 }}
              />
            </div>
          ))}
        </Stack>
      )}
    </Box>
  );
}

/** Clicks per view as a whole percent, or '–' when there were no views (or the API sent no count). */
const rate = (clicks: number | undefined, views: number) =>
  clicks === undefined || views === 0
    ? "–"
    : `${Math.round((clicks / views) * 100)}%`;

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

export function AnalyticsPanel({ treeId }: { treeId: string }) {
  const [days, setDays] = useState(30);
  const { data, isPending, error } = useAnalytics(treeId, days);

  if (error) return <Alert severity="error">{errorMessage(error)}</Alert>;

  const ctr = data ? rate(data.period.clicks, data.period.views) : "–";
  const maxClicks = Math.max(1, ...(data?.links.map((l) => l.clicks) ?? [0]));

  return (
    <Stack spacing={2}>
      <ToggleButtonGroup
        exclusive
        size="small"
        value={days}
        onChange={(_e, v: number | null) => v && setDays(v)}
        sx={{ alignSelf: "flex-start" }}
      >
        <ToggleButton value={7}>7 days</ToggleButton>
        <ToggleButton value={30}>30 days</ToggleButton>
        <ToggleButton value={90}>90 days</ToggleButton>
      </ToggleButtonGroup>

      {isPending || !data ? (
        <Skeleton variant="rounded" height={360} />
      ) : (
        <>
          <Box
            sx={{
              display: "grid",
              gap: 1.5,
              gridTemplateColumns: { xs: "1fr 1fr", sm: "repeat(4, 1fr)" },
            }}
          >
            <StatCard
              label="Views"
              value={data.period.views.toLocaleString()}
              hint={`${data.totals.views.toLocaleString()} all time`}
            />
            <StatCard
              label="Unique visitors"
              value={data.period.visitors?.toLocaleString() ?? "–"}
              hint="Counted once a day"
            />
            <StatCard
              label="Clicks"
              value={data.period.clicks.toLocaleString()}
              hint={`${data.totals.clicks.toLocaleString()} all time`}
            />
            <StatCard label="Click rate" value={ctr} hint="Clicks per view" />
          </Box>

          <Card sx={{ p: 2 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
              Activity
            </Typography>
            <LineChart
              height={260}
              xAxis={[
                {
                  scaleType: "point",
                  data: data.daily.map((d) => shortDate(d.date)),
                },
              ]}
              series={[
                {
                  data: data.daily.map((d) => d.views),
                  label: "Views",
                  showMark: false,
                  area: true,
                },
                // Older APIs send no visitors.
                ...(data.period.visitors === undefined
                  ? []
                  : [
                      {
                        data: data.daily.map((d) => d.visitors ?? 0),
                        label: "Visitors",
                        showMark: false,
                      },
                    ]),
                {
                  data: data.daily.map((d) => d.clicks),
                  label: "Clicks",
                  showMark: false,
                },
              ]}
              margin={{ left: 0, right: 10 }}
            />
            <Typography variant="caption" color="text.secondary">
              Days are in UTC.
            </Typography>
          </Card>

          {data.breakdowns && (
            <Card sx={{ p: 2 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
                Where visitors come from
              </Typography>
              <Typography
                variant="caption"
                color="text.secondary"
                component="p"
                sx={{ mb: 1.5 }}
              >
                Views in the last {days} days. Bots and repeat views within 30
                minutes are not counted.
              </Typography>
              <Box
                sx={{
                  display: "grid",
                  gap: 2.5,
                  gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                }}
              >
                {/* Countries only once some are known (needs a country header in front of the API). */}
                {BREAKDOWNS.filter(
                  ({ kind }) =>
                    kind !== "countries" ||
                    hasKnownCountry(data.breakdowns?.countries),
                ).map(({ kind, title }) => (
                  <Breakdown
                    key={kind}
                    kind={kind}
                    title={title}
                    entries={data.breakdowns?.[kind] ?? []}
                  />
                ))}
              </Box>
            </Card>
          )}

          <Card sx={{ p: 2 }}>
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 600, mb: data.links.length ? 0 : 1.5 }}
            >
              Clicks per link
            </Typography>
            {data.links.length === 0 ? (
              <Typography color="text.secondary">No links yet.</Typography>
            ) : (
              <Stack spacing={1.5}>
                <Typography variant="caption" color="text.secondary">
                  Bars show all-time clicks. Click rate is the link's clicks per
                  page view in the last {days} days.
                </Typography>
                {data.links.map((l) => (
                  <div key={l.id} data-testid="link-stat">
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ justifyContent: "space-between", mb: 0.5 }}
                    >
                      <Typography
                        variant="body2"
                        noWrap
                        sx={{
                          minWidth: 0,
                          color: l.enabled ? "text.primary" : "text.disabled",
                        }}
                      >
                        {l.title}
                        {!l.enabled && " (hidden)"}
                      </Typography>
                      <Stack
                        direction="row"
                        spacing={1.5}
                        sx={{ flexShrink: 0 }}
                      >
                        <Typography
                          variant="body2"
                          color="text.secondary"
                          title={`${(l.periodClicks ?? 0).toLocaleString()} clicks in the last ${days} days`}
                        >
                          {rate(l.periodClicks, data.period.views)} click rate
                        </Typography>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {l.clicks.toLocaleString()}
                        </Typography>
                      </Stack>
                    </Stack>
                    <LinearProgress
                      variant="determinate"
                      value={(l.clicks / maxClicks) * 100}
                      sx={{ height: 6, borderRadius: 3 }}
                    />
                  </div>
                ))}
              </Stack>
            )}
          </Card>
        </>
      )}
    </Stack>
  );
}
