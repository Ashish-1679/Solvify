const reputationTiers = [
    {
        min: 0,
        name: "New Developer",
        icon: "sprout",
        description: "A starting point for contributions on Solvify.",
        className: "border-slate-200 bg-slate-50 text-slate-700"
    },
    {
        min: 1,
        name: "First Contributor",
        icon: "medal",
        description: "First successful collaboration completed.",
        className: "border-amber-700/25 bg-amber-700/10 text-amber-800"
    },
    {
        min: 5,
        name: "Active Contributor",
        icon: "award",
        description: "A growing record of successful contributions.",
        className: "border-slate-300 bg-slate-100 text-slate-700"
    },
    {
        min: 10,
        name: "Experienced Contributor",
        icon: "trophy",
        description: "Consistent contributions that help other developers.",
        className: "border-amber-300 bg-amber-50 text-amber-800"
    },
    {
        min: 25,
        name: "Expert Contributor",
        icon: "gem",
        description: "An exceptional record of successful contributions.",
        className: "border-violet-200 bg-violet-50 text-violet-800"
    }
];

export function getReputationBadge(reputation) {
    if (
        typeof reputation !== "number" ||
        !Number.isInteger(reputation) ||
        reputation < 0
    ) {
        return null;
    }

    let tierIndex = 0;
    for (let index = 1; index < reputationTiers.length; index += 1) {
        if (reputation >= reputationTiers[index].min) {
            tierIndex = index;
        }
    }

    const tier = reputationTiers[tierIndex];
    const nextTier = reputationTiers[tierIndex + 1] || null;

    return {
        ...tier,
        nextTier: nextTier?.name || null,
        nextThreshold: nextTier?.min ?? null,
        pointsRemaining: nextTier ? nextTier.min - reputation : null,
        progress: nextTier
            ? Math.round(
                ((reputation - tier.min) / (nextTier.min - tier.min)) * 100
            )
            : null
    };
}
