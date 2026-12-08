.class public final synthetic Landroidx/compose/animation/AnimateBoundsModifierKt$$ExternalSyntheticLambda1;
.super Ljava/lang/Object;
.source "D8$$SyntheticClass"

# interfaces
.implements Lkotlin/jvm/functions/Function2;


# direct methods
.method public synthetic constructor <init>()V
    .locals 0

    .line 0
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public final invoke(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;
    .locals 0

    .line 0
    check-cast p1, Landroidx/compose/ui/unit/IntSize;

    check-cast p2, Landroidx/compose/ui/unit/Constraints;

    invoke-static {p1, p2}, Landroidx/compose/animation/AnimateBoundsModifierKt;->animateBounds$lambda$0(Landroidx/compose/ui/unit/IntSize;Landroidx/compose/ui/unit/Constraints;)Landroidx/compose/ui/unit/Constraints;

    move-result-object p0

    return-object p0
.end method
