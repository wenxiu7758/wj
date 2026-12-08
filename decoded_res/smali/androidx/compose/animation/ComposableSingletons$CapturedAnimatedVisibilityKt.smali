.class public final Landroidx/compose/animation/ComposableSingletons$CapturedAnimatedVisibilityKt;
.super Ljava/lang/Object;
.source "CapturedAnimatedVisibility.kt"


# annotations
.annotation runtime Lkotlin/Metadata;
    k = 0x3
    mv = {
        0x2,
        0x2,
        0x0
    }
    xi = 0x30
.end annotation


# static fields
.field public static final INSTANCE:Landroidx/compose/animation/ComposableSingletons$CapturedAnimatedVisibilityKt;

.field private static lambda$-649244732:Lkotlin/jvm/functions/Function2;
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "Lkotlin/jvm/functions/Function2<",
            "Landroidx/compose/runtime/Composer;",
            "Ljava/lang/Integer;",
            "Lkotlin/Unit;",
            ">;"
        }
    .end annotation
.end field


# direct methods
.method static constructor <clinit>()V
    .locals 3

    new-instance v0, Landroidx/compose/animation/ComposableSingletons$CapturedAnimatedVisibilityKt;

    invoke-direct {v0}, Landroidx/compose/animation/ComposableSingletons$CapturedAnimatedVisibilityKt;-><init>()V

    sput-object v0, Landroidx/compose/animation/ComposableSingletons$CapturedAnimatedVisibilityKt;->INSTANCE:Landroidx/compose/animation/ComposableSingletons$CapturedAnimatedVisibilityKt;

    .line 125
    new-instance v0, Landroidx/compose/animation/ComposableSingletons$CapturedAnimatedVisibilityKt$$ExternalSyntheticLambda0;

    invoke-direct {v0}, Landroidx/compose/animation/ComposableSingletons$CapturedAnimatedVisibilityKt$$ExternalSyntheticLambda0;-><init>()V

    const v1, -0x26b2b03c

    const/4 v2, 0x0

    invoke-static {v1, v2, v0}, Landroidx/compose/runtime/internal/ComposableLambdaKt;->composableLambdaInstance(IZLjava/lang/Object;)Landroidx/compose/runtime/internal/ComposableLambda;

    move-result-object v0

    check-cast v0, Lkotlin/jvm/functions/Function2;

    sput-object v0, Landroidx/compose/animation/ComposableSingletons$CapturedAnimatedVisibilityKt;->lambda$-649244732:Lkotlin/jvm/functions/Function2;

    return-void
.end method

.method public constructor <init>()V
    .locals 0

    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method

.method static final lambda__649244732$lambda$0(Landroidx/compose/runtime/Composer;I)Lkotlin/Unit;
    .locals 2

    const-string v0, "C:CapturedAnimatedVisibility.kt#xbi5r1"

    invoke-static {p0, v0}, Landroidx/compose/runtime/ComposerKt;->sourceInformation(Landroidx/compose/runtime/Composer;Ljava/lang/String;)V

    and-int/lit8 v0, p1, 0x3

    const/4 v1, 0x2

    if-eq v0, v1, :cond_0

    const/4 v0, 0x1

    goto :goto_0

    :cond_0
    const/4 v0, 0x0

    :goto_0
    and-int/lit8 v1, p1, 0x1

    invoke-interface {p0, v0, v1}, Landroidx/compose/runtime/Composer;->shouldExecute(ZI)Z

    move-result v0

    if-eqz v0, :cond_2

    invoke-static {}, Landroidx/compose/runtime/ComposerKt;->isTraceInProgress()Z

    move-result p0

    if-eqz p0, :cond_1

    const/4 p0, -0x1

    const-string v0, "androidx.compose.animation.ComposableSingletons$CapturedAnimatedVisibilityKt.lambda$-649244732.<anonymous> (CapturedAnimatedVisibility.kt:124)"

    const v1, -0x26b2b03c

    invoke-static {v1, p1, p0, v0}, Landroidx/compose/runtime/ComposerKt;->traceEventStart(IIILjava/lang/String;)V

    .line 125
    :cond_1
    invoke-static {}, Landroidx/compose/runtime/ComposerKt;->isTraceInProgress()Z

    move-result p0

    if-eqz p0, :cond_3

    invoke-static {}, Landroidx/compose/runtime/ComposerKt;->traceEventEnd()V

    goto :goto_1

    :cond_2
    invoke-interface {p0}, Landroidx/compose/runtime/Composer;->skipToGroupEnd()V

    :cond_3
    :goto_1
    sget-object p0, Lkotlin/Unit;->INSTANCE:Lkotlin/Unit;

    return-object p0
.end method


# virtual methods
.method public final getLambda$-649244732$androidx_compose_animation_animation()Lkotlin/jvm/functions/Function2;
    .locals 0
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "()",
            "Lkotlin/jvm/functions/Function2<",
            "Landroidx/compose/runtime/Composer;",
            "Ljava/lang/Integer;",
            "Lkotlin/Unit;",
            ">;"
        }
    .end annotation

    sget-object p0, Landroidx/compose/animation/ComposableSingletons$CapturedAnimatedVisibilityKt;->lambda$-649244732:Lkotlin/jvm/functions/Function2;

    return-object p0
.end method
