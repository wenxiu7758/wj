.class public final synthetic Landroidx/compose/animation/BoundsAnimation$$ExternalSyntheticLambda0;
.super Ljava/lang/Object;
.source "D8$$SyntheticClass"

# interfaces
.implements Lkotlin/jvm/functions/Function1;


# instance fields
.field public final synthetic f$0:Landroidx/compose/animation/BoundsAnimation;


# direct methods
.method public synthetic constructor <init>(Landroidx/compose/animation/BoundsAnimation;)V
    .locals 0

    .line 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    iput-object p1, p0, Landroidx/compose/animation/BoundsAnimation$$ExternalSyntheticLambda0;->f$0:Landroidx/compose/animation/BoundsAnimation;

    return-void
.end method


# virtual methods
.method public final invoke(Ljava/lang/Object;)Ljava/lang/Object;
    .locals 0

    .line 0
    iget-object p0, p0, Landroidx/compose/animation/BoundsAnimation$$ExternalSyntheticLambda0;->f$0:Landroidx/compose/animation/BoundsAnimation;

    check-cast p1, Landroidx/compose/animation/core/Transition$Segment;

    invoke-static {p0, p1}, Landroidx/compose/animation/BoundsAnimation;->transitionSpecLambda$lambda$0(Landroidx/compose/animation/BoundsAnimation;Landroidx/compose/animation/core/Transition$Segment;)Landroidx/compose/animation/core/FiniteAnimationSpec;

    move-result-object p0

    return-object p0
.end method
