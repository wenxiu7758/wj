.class public final synthetic Landroidx/compose/animation/EnterExitTransitionKt$$ExternalSyntheticLambda24;
.super Ljava/lang/Object;
.source "D8$$SyntheticClass"

# interfaces
.implements Lkotlin/jvm/functions/Function1;


# instance fields
.field public final synthetic f$0:Landroidx/compose/animation/SharedMutableTransformState;

.field public final synthetic f$1:Landroidx/compose/runtime/State;

.field public final synthetic f$2:Landroidx/compose/runtime/State;

.field public final synthetic f$3:Landroidx/compose/runtime/State;


# direct methods
.method public synthetic constructor <init>(Landroidx/compose/animation/SharedMutableTransformState;Landroidx/compose/runtime/State;Landroidx/compose/runtime/State;Landroidx/compose/runtime/State;)V
    .locals 0

    .line 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Landroidx/compose/animation/EnterExitTransitionKt$$ExternalSyntheticLambda24;->f$0:Landroidx/compose/animation/SharedMutableTransformState;

    iput-object p2, p0, Landroidx/compose/animation/EnterExitTransitionKt$$ExternalSyntheticLambda24;->f$1:Landroidx/compose/runtime/State;

    iput-object p3, p0, Landroidx/compose/animation/EnterExitTransitionKt$$ExternalSyntheticLambda24;->f$2:Landroidx/compose/runtime/State;

    iput-object p4, p0, Landroidx/compose/animation/EnterExitTransitionKt$$ExternalSyntheticLambda24;->f$3:Landroidx/compose/runtime/State;

    return-void
.end method


# virtual methods
.method public final invoke(Ljava/lang/Object;)Ljava/lang/Object;
    .locals 3

    .line 0
    iget-object v0, p0, Landroidx/compose/animation/EnterExitTransitionKt$$ExternalSyntheticLambda24;->f$0:Landroidx/compose/animation/SharedMutableTransformState;

    iget-object v1, p0, Landroidx/compose/animation/EnterExitTransitionKt$$ExternalSyntheticLambda24;->f$1:Landroidx/compose/runtime/State;

    iget-object v2, p0, Landroidx/compose/animation/EnterExitTransitionKt$$ExternalSyntheticLambda24;->f$2:Landroidx/compose/runtime/State;

    iget-object p0, p0, Landroidx/compose/animation/EnterExitTransitionKt$$ExternalSyntheticLambda24;->f$3:Landroidx/compose/runtime/State;

    check-cast p1, Landroidx/compose/ui/graphics/GraphicsLayerScope;

    invoke-static {v0, v1, v2, p0, p1}, Landroidx/compose/animation/EnterExitTransitionKt;->$r8$lambda$6On2SMpuA3PsuDRZgyQD8oMQAe4(Landroidx/compose/animation/SharedMutableTransformState;Landroidx/compose/runtime/State;Landroidx/compose/runtime/State;Landroidx/compose/runtime/State;Landroidx/compose/ui/graphics/GraphicsLayerScope;)Lkotlin/Unit;

    move-result-object p0

    return-object p0
.end method
