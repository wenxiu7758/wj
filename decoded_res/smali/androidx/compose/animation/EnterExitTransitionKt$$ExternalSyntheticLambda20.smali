.class public final synthetic Landroidx/compose/animation/EnterExitTransitionKt$$ExternalSyntheticLambda20;
.super Ljava/lang/Object;
.source "D8$$SyntheticClass"

# interfaces
.implements Lkotlin/jvm/functions/Function1;


# instance fields
.field public final synthetic f$0:Landroidx/compose/animation/EnterTransition;

.field public final synthetic f$1:Landroidx/compose/animation/ExitTransition;


# direct methods
.method public synthetic constructor <init>(Landroidx/compose/animation/EnterTransition;Landroidx/compose/animation/ExitTransition;)V
    .locals 0

    .line 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Landroidx/compose/animation/EnterExitTransitionKt$$ExternalSyntheticLambda20;->f$0:Landroidx/compose/animation/EnterTransition;

    iput-object p2, p0, Landroidx/compose/animation/EnterExitTransitionKt$$ExternalSyntheticLambda20;->f$1:Landroidx/compose/animation/ExitTransition;

    return-void
.end method


# virtual methods
.method public final invoke(Ljava/lang/Object;)Ljava/lang/Object;
    .locals 1

    .line 0
    iget-object v0, p0, Landroidx/compose/animation/EnterExitTransitionKt$$ExternalSyntheticLambda20;->f$0:Landroidx/compose/animation/EnterTransition;

    iget-object p0, p0, Landroidx/compose/animation/EnterExitTransitionKt$$ExternalSyntheticLambda20;->f$1:Landroidx/compose/animation/ExitTransition;

    check-cast p1, Landroidx/compose/animation/EnterExitState;

    invoke-static {v0, p0, p1}, Landroidx/compose/animation/EnterExitTransitionKt;->$r8$lambda$-TvM2OujEsowfmOv5B8JwGPF8UU(Landroidx/compose/animation/EnterTransition;Landroidx/compose/animation/ExitTransition;Landroidx/compose/animation/EnterExitState;)F

    move-result p0

    invoke-static {p0}, Ljava/lang/Float;->valueOf(F)Ljava/lang/Float;

    move-result-object p0

    return-object p0
.end method
