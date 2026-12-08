.class public final synthetic Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;
.super Ljava/lang/Object;
.source "D8$$SyntheticClass"

# interfaces
.implements Lkotlin/jvm/functions/Function2;


# instance fields
.field public final synthetic f$0:Ljava/lang/Object;

.field public final synthetic f$1:Landroidx/compose/animation/core/Transition;

.field public final synthetic f$2:Landroidx/compose/animation/MutableContentTransform;

.field public final synthetic f$3:Landroidx/compose/runtime/snapshots/SnapshotStateList;

.field public final synthetic f$4:Landroidx/compose/animation/PendingAnimatedContentTransitionScope;

.field public final synthetic f$5:Lkotlin/jvm/functions/Function1;

.field public final synthetic f$6:Landroidx/compose/animation/AnimatedContentTransitionScopeImpl;

.field public final synthetic f$7:Lkotlin/jvm/functions/Function1;

.field public final synthetic f$8:Ljava/lang/Object;

.field public final synthetic f$9:Lkotlin/jvm/functions/Function4;


# direct methods
.method public synthetic constructor <init>(Ljava/lang/Object;Landroidx/compose/animation/core/Transition;Landroidx/compose/animation/MutableContentTransform;Landroidx/compose/runtime/snapshots/SnapshotStateList;Landroidx/compose/animation/PendingAnimatedContentTransitionScope;Lkotlin/jvm/functions/Function1;Landroidx/compose/animation/AnimatedContentTransitionScopeImpl;Lkotlin/jvm/functions/Function1;Ljava/lang/Object;Lkotlin/jvm/functions/Function4;)V
    .locals 0

    .line 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$0:Ljava/lang/Object;

    iput-object p2, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$1:Landroidx/compose/animation/core/Transition;

    iput-object p3, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$2:Landroidx/compose/animation/MutableContentTransform;

    iput-object p4, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$3:Landroidx/compose/runtime/snapshots/SnapshotStateList;

    iput-object p5, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$4:Landroidx/compose/animation/PendingAnimatedContentTransitionScope;

    iput-object p6, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$5:Lkotlin/jvm/functions/Function1;

    iput-object p7, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$6:Landroidx/compose/animation/AnimatedContentTransitionScopeImpl;

    iput-object p8, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$7:Lkotlin/jvm/functions/Function1;

    iput-object p9, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$8:Ljava/lang/Object;

    iput-object p10, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$9:Lkotlin/jvm/functions/Function4;

    return-void
.end method


# virtual methods
.method public final invoke(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;
    .locals 12

    .line 0
    iget-object v0, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$0:Ljava/lang/Object;

    iget-object v1, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$1:Landroidx/compose/animation/core/Transition;

    iget-object v2, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$2:Landroidx/compose/animation/MutableContentTransform;

    iget-object v3, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$3:Landroidx/compose/runtime/snapshots/SnapshotStateList;

    iget-object v4, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$4:Landroidx/compose/animation/PendingAnimatedContentTransitionScope;

    iget-object v5, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$5:Lkotlin/jvm/functions/Function1;

    iget-object v6, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$6:Landroidx/compose/animation/AnimatedContentTransitionScopeImpl;

    iget-object v7, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$7:Lkotlin/jvm/functions/Function1;

    iget-object v8, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$8:Ljava/lang/Object;

    iget-object v9, p0, Landroidx/compose/animation/AnimatedContentKt$$ExternalSyntheticLambda15;->f$9:Lkotlin/jvm/functions/Function4;

    move-object v10, p1

    check-cast v10, Landroidx/compose/runtime/Composer;

    check-cast p2, Ljava/lang/Integer;

    invoke-virtual {p2}, Ljava/lang/Integer;->intValue()I

    move-result v11

    invoke-static/range {v0 .. v11}, Landroidx/compose/animation/AnimatedContentKt;->$r8$lambda$q6EgoYTD7Z71J3d6zN3erxQvviM(Ljava/lang/Object;Landroidx/compose/animation/core/Transition;Landroidx/compose/animation/MutableContentTransform;Landroidx/compose/runtime/snapshots/SnapshotStateList;Landroidx/compose/animation/PendingAnimatedContentTransitionScope;Lkotlin/jvm/functions/Function1;Landroidx/compose/animation/AnimatedContentTransitionScopeImpl;Lkotlin/jvm/functions/Function1;Ljava/lang/Object;Lkotlin/jvm/functions/Function4;Landroidx/compose/runtime/Composer;I)Lkotlin/Unit;

    move-result-object p0

    return-object p0
.end method
