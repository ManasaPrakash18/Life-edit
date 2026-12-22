import React from 'react';
import type { DsaTopicMastery } from '@life-edit/shared';
import { Badge, Card } from '../ui';

interface SkillNode {
  topic: string;
  label: string;
  x: number;
  y: number;
}

const NODES: SkillNode[] = [
  // Row 1 — Foundations
  { topic: 'Arrays and Strings', label: 'Arrays & Strings', x: 90, y: 60 },
  { topic: 'Hashing', label: 'Hashing', x: 260, y: 60 },
  { topic: 'Two Pointers', label: 'Two Pointers', x: 430, y: 60 },
  { topic: 'Sliding Window', label: 'Sliding Window', x: 600, y: 60 },
  { topic: 'Sorting and Searching', label: 'Sorting', x: 770, y: 60 },
  { topic: 'Binary Search', label: 'Binary Search', x: 940, y: 60 },

  // Row 2 — Linear & Recursive Core
  { topic: 'Recursion', label: 'Recursion', x: 160, y: 185 },
  { topic: 'Backtracking', label: 'Backtracking', x: 340, y: 185 },
  { topic: 'Linked Lists', label: 'Linked Lists', x: 520, y: 185 },
  { topic: 'Stacks and Queues', label: 'Stacks & Queues', x: 700, y: 185 },
  { topic: 'Greedy Algorithms', label: 'Greedy', x: 880, y: 185 },

  // Row 3 — Trees & Priority
  { topic: 'Trees', label: 'Trees', x: 220, y: 310 },
  { topic: 'Binary Search Trees', label: 'BST', x: 430, y: 310 },
  { topic: 'Heaps', label: 'Heaps', x: 640, y: 310 },
  { topic: 'Bit Manipulation', label: 'Bit Manip.', x: 850, y: 310 },

  // Row 4 — Advanced Connections
  { topic: 'Graphs', label: 'Graphs', x: 280, y: 425 },
  { topic: 'Dynamic Programming', label: 'Dynamic Prog.', x: 530, y: 425 },
  { topic: 'Tries', label: 'Tries', x: 780, y: 425 },
];

const EDGES: Array<[string, string]> = [
  ['Arrays and Strings', 'Hashing'],
  ['Hashing', 'Two Pointers'],
  ['Two Pointers', 'Sliding Window'],
  ['Sliding Window', 'Sorting and Searching'],
  ['Sorting and Searching', 'Binary Search'],
  ['Arrays and Strings', 'Recursion'],
  ['Recursion', 'Backtracking'],
  ['Recursion', 'Trees'],
  ['Two Pointers', 'Linked Lists'],
  ['Linked Lists', 'Stacks and Queues'],
  ['Sorting and Searching', 'Greedy Algorithms'],
  ['Trees', 'Binary Search Trees'],
  ['Trees', 'Graphs'],
  ['Stacks and Queues', 'Heaps'],
  ['Heaps', 'Graphs'],
  ['Backtracking', 'Dynamic Programming'],
  ['Binary Search Trees', 'Tries'],
  ['Greedy Algorithms', 'Dynamic Programming'],
  ['Arrays and Strings', 'Bit Manipulation'],
];

const FILL_BY_LABEL: Record<DsaTopicMastery['masteryLabel'], string> = {
  Unexplored: '#EAE3D6',
  Foundational: '#F4DFC9',
  Building: '#D8EBF4',
  Solid: '#D5E5E0',
  Strong: '#CFE9D7',
};

export function DsaSkillTree({ mastery }: { mastery: DsaTopicMastery[] }) {
  const [selected, setSelected] = React.useState<string>('Arrays and Strings');
  const map = React.useMemo(() => new Map(mastery.map((m) => [m.topic, m])), [mastery]);
  const nodeMap = React.useMemo(() => new Map(NODES.map((n) => [n.topic, n])), []);
  const active = map.get(selected);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-[var(--text-secondary)]">
          Nodes light up based on <strong>true understanding</strong> (independence + confidence +
          spaced retention), not raw question count. Tap any node to inspect.
        </p>
        <div className="flex flex-wrap gap-1.5 text-[10px] font-bold">
          <Badge tone="cream">Unexplored</Badge>
          <Badge tone="peach">Foundational</Badge>
          <Badge tone="sky">Building</Badge>
          <Badge tone="mint">Strong</Badge>
        </div>
      </div>

      <Card className="tone-cream p-3 sm:p-4 overflow-x-auto soft-scrollbar">
        <svg
          viewBox="0 0 1030 490"
          className="w-full min-w-[700px] h-auto select-none"
          role="img"
          aria-label="Connected DSA Skill Tree map"
        >
          {/* Connection lines */}
          {EDGES.map(([from, to]) => {
            const a = nodeMap.get(from);
            const b = nodeMap.get(to);
            if (!a || !b) return null;
            const fromScore = map.get(from)?.masteryScore ?? 0;
            const activeEdge = fromScore >= 38;
            return (
              <line
                key={`${from}-${to}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={activeEdge ? '#1E6B68' : '#332E29'}
                strokeOpacity={activeEdge ? 0.85 : 0.25}
                strokeWidth={activeEdge ? 3.5 : 2}
                strokeDasharray={activeEdge ? undefined : '6 5'}
              />
            );
          })}

          {/* Topic Nodes */}
          {NODES.map((node) => {
            const info = map.get(node.topic);
            const label = info?.masteryLabel ?? 'Unexplored';
            const score = info?.masteryScore ?? 0;
            const isSel = selected === node.topic;
            return (
              <g
                key={node.topic}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => setSelected(node.topic)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={-68}
                  y={-28}
                  width={136}
                  height={56}
                  rx={16}
                  fill={FILL_BY_LABEL[label]}
                  stroke="#332E29"
                  strokeWidth={isSel ? 3.5 : 2}
                />
                <text
                  textAnchor="middle"
                  y={-4}
                  fontSize="12"
                  fontWeight="800"
                  fill="#332E29"
                >
                  {node.label}
                </text>
                <text
                  textAnchor="middle"
                  y={15}
                  fontSize="10"
                  fontWeight="700"
                  fill="#5A5248"
                >
                  {score}% · {label}
                </text>
              </g>
            );
          })}
        </svg>
      </Card>

      {active && (
        <Card className="tone-lavender p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-extrabold">{active.topic}</h3>
              <Badge tone="cream">{active.masteryLabel} ({active.masteryScore}%)</Badge>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Attempted: <strong>{active.attempted}</strong> · Solved solo:{' '}
              <strong>{active.solvedIndependently}</strong> · Confidence:{' '}
              <strong>{active.recentConfidence ?? '—'}</strong> · Revisions due:{' '}
              <strong>{active.revisionsDue}</strong>
            </p>
            {active.commonMistakes.length > 0 && (
              <p className="text-xs opacity-85">Watch out for: {active.commonMistakes[0]}</p>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
