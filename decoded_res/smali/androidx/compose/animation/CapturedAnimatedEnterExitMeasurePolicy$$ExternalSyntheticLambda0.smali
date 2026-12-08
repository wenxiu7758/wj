.class public final synthetic Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy$$ExternalSyntheticLambda0;
.super Ljava/lang/Object;
.source "D8$$SyntheticClass"

# interfaces
.implements Lkotlin/jvm/functions/Function1;


# instance fields
.field public final synthetic f$0:Ljava/util/List;

.field public final synthetic f$1:Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;


# direct methods
.method public synthetic constructor <init>(Ljava/util/List;Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;)V
    .locals 0

    .line 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy$$ExternalSyntheticLambda0;->f$0:Ljava/util/List;

    iput-object p2, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy$$ExternalSyntheticLambda0;->f$1:Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;

    return-void
.end method


# virtual methods
.method public final invoke(Ljava/lang/Object;)Ljava/lang/Object;
    .locals 1

    .line 0
    iget-object v0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy$$ExternalSyntheticLambda0;->f$0:Ljava/util/List;

    iget-object p0, p0, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy$$ExternalSyntheticLambda0;->f$1:Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;

    check-cast p1, Landroidx/compose/ui/layout/Placeable$PlacementScope;

    invoke-static {v0, p0, p1}, Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;->measure_3p2s80s$lambda$3(Ljava/util/List;Landroidx/compose/animation/CapturedAnimatedEnterExitMeasurePolicy;Landroidx/compose/ui/layout/Placeable$PlacementScope;)Lkotlin/Unit;

    move-result-object p0

    return-object p0
.end method
