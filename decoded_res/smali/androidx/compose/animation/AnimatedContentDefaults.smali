.class public final Landroidx/compose/animation/AnimatedContentDefaults;
.super Ljava/lang/Object;
.source "AnimatedContent.kt"


# annotations
.annotation runtime Lkotlin/Metadata;
    d1 = {
        "\u0000(\n\u0002\u0018\u0002\n\u0002\u0010\u0000\n\u0002\u0008\u0003\n\u0002\u0018\u0002\n\u0002\u0018\u0002\n\u0002\u0008\u0003\n\u0002\u0018\u0002\n\u0002\u0008\u0003\n\u0002\u0018\u0002\n\u0002\u0008\u0003\u0008\u00c1\u0002\u0018\u00002\u00020\u0001B\t\u0008\u0002\u00a2\u0006\u0004\u0008\u0002\u0010\u0003R\u001a\u0010\u0004\u001a\u0008\u0012\u0004\u0012\u00020\u00060\u0005X\u0080\u0004\u00a2\u0006\u0008\n\u0000\u001a\u0004\u0008\u0007\u0010\u0008R\u0014\u0010\t\u001a\u00020\nX\u0080\u0004\u00a2\u0006\u0008\n\u0000\u001a\u0004\u0008\u000b\u0010\u000cR\u0014\u0010\r\u001a\u00020\u000eX\u0080\u0004\u00a2\u0006\u0008\n\u0000\u001a\u0004\u0008\u000f\u0010\u0010\u00a8\u0006\u0011"
    }
    d2 = {
        "Landroidx/compose/animation/AnimatedContentDefaults;",
        "",
        "<init>",
        "()V",
        "SizeAnimationSpec",
        "Landroidx/compose/animation/core/FiniteAnimationSpec;",
        "Landroidx/compose/ui/unit/IntSize;",
        "getSizeAnimationSpec$androidx_compose_animation_animation",
        "()Landroidx/compose/animation/core/FiniteAnimationSpec;",
        "SizeTransform",
        "Landroidx/compose/animation/SizeTransform;",
        "getSizeTransform$androidx_compose_animation_animation",
        "()Landroidx/compose/animation/SizeTransform;",
        "ContentTransform",
        "Landroidx/compose/animation/ContentTransform;",
        "getContentTransform$androidx_compose_animation_animation",
        "()Landroidx/compose/animation/ContentTransform;",
        "androidx.compose.animation:animation"
    }
    k = 0x1
    mv = {
        0x2,
        0x2,
        0x0
    }
    xi = 0x30
.end annotation


# static fields
.field public static final $stable:I

.field private static final ContentTransform:Landroidx/compose/animation/ContentTransform;

.field public static final INSTANCE:Landroidx/compose/animation/AnimatedContentDefaults;

.field private static final SizeAnimationSpec:Landroidx/compose/animation/core/FiniteAnimationSpec;
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "Landroidx/compose/animation/core/FiniteAnimationSpec<",
            "Landroidx/compose/ui/unit/IntSize;",
            ">;"
        }
    .end annotation
.end field

.field private static final SizeTransform:Landroidx/compose/animation/SizeTransform;


# direct methods
.method static constructor <clinit>()V
    .locals 14

    new-instance v0, Landroidx/compose/animation/AnimatedContentDefaults;

    invoke-direct {v0}, Landroidx/compose/animation/AnimatedContentDefaults;-><init>()V

    sput-object v0, Landroidx/compose/animation/AnimatedContentDefaults;->INSTANCE:Landroidx/compose/animation/AnimatedContentDefaults;

    .line 296
    sget-object v0, Landroidx/compose/ui/unit/IntSize;->Companion:Landroidx/compose/ui/unit/IntSize$Companion;

    invoke-static {v0}, Landroidx/compose/animation/core/VisibilityThresholdsKt;->getVisibilityThreshold(Landroidx/compose/ui/unit/IntSize$Companion;)J

    move-result-wide v0

    invoke-static {v0, v1}, Landroidx/compose/ui/unit/IntSize;->box-impl(J)Landroidx/compose/ui/unit/IntSize;

    move-result-object v0

    const/4 v1, 0x0

    const/high16 v2, 0x43c80000    # 400.0f

    const/4 v3, 0x1

    const/4 v4, 0x0

    .line 294
    invoke-static {v1, v2, v0, v3, v4}, Landroidx/compose/animation/core/AnimationSpecKt;->spring$default(FFLjava/lang/Object;ILjava/lang/Object;)Landroidx/compose/animation/core/SpringSpec;

    move-result-object v0

    check-cast v0, Landroidx/compose/animation/core/FiniteAnimationSpec;

    sput-object v0, Landroidx/compose/animation/AnimatedContentDefaults;->SizeAnimationSpec:Landroidx/compose/animation/core/FiniteAnimationSpec;

    const/4 v0, 0x3

    const/4 v2, 0x0

    .line 300
    invoke-static {v2, v4, v0, v4}, Landroidx/compose/animation/AnimatedContentKt;->SizeTransform$default(ZLkotlin/jvm/functions/Function2;ILjava/lang/Object;)Landroidx/compose/animation/SizeTransform;

    move-result-object v0

    sput-object v0, Landroidx/compose/animation/AnimatedContentDefaults;->SizeTransform:Landroidx/compose/animation/SizeTransform;

    const/16 v0, 0xdc

    const/16 v3, 0x5a

    const/4 v5, 0x4

    .line 304
    invoke-static {v0, v3, v4, v5, v4}, Landroidx/compose/animation/core/AnimationSpecKt;->tween$default(IILandroidx/compose/animation/core/Easing;ILjava/lang/Object;)Landroidx/compose/animation/core/TweenSpec;

    move-result-object v6

    check-cast v6, Landroidx/compose/animation/core/FiniteAnimationSpec;

    const/4 v7, 0x2

    invoke-static {v6, v1, v7, v4}, Landroidx/compose/animation/EnterExitTransitionKt;->fadeIn$default(Landroidx/compose/animation/core/FiniteAnimationSpec;FILjava/lang/Object;)Landroidx/compose/animation/EnterTransition;

    move-result-object v6

    .line 305
    invoke-static {v0, v3, v4, v5, v4}, Landroidx/compose/animation/core/AnimationSpecKt;->tween$default(IILandroidx/compose/animation/core/Easing;ILjava/lang/Object;)Landroidx/compose/animation/core/TweenSpec;

    move-result-object v0

    move-object v8, v0

    check-cast v8, Landroidx/compose/animation/core/FiniteAnimationSpec;

    const/4 v12, 0x4

    const/4 v13, 0x0

    const v9, 0x3f6b851f    # 0.92f

    const-wide/16 v10, 0x0

    invoke-static/range {v8 .. v13}, Landroidx/compose/animation/EnterExitTransitionKt;->scaleIn-L8ZKh-E$default(Landroidx/compose/animation/core/FiniteAnimationSpec;FJILjava/lang/Object;)Landroidx/compose/animation/EnterTransition;

    move-result-object v0

    .line 304
    invoke-virtual {v6, v0}, Landroidx/compose/animation/EnterTransition;->plus(Landroidx/compose/animation/EnterTransition;)Landroidx/compose/animation/EnterTransition;

    move-result-object v0

    const/4 v5, 0x6

    .line 306
    invoke-static {v3, v2, v4, v5, v4}, Landroidx/compose/animation/core/AnimationSpecKt;->tween$default(IILandroidx/compose/animation/core/Easing;ILjava/lang/Object;)Landroidx/compose/animation/core/TweenSpec;

    move-result-object v2

    check-cast v2, Landroidx/compose/animation/core/FiniteAnimationSpec;

    invoke-static {v2, v1, v7, v4}, Landroidx/compose/animation/EnterExitTransitionKt;->fadeOut$default(Landroidx/compose/animation/core/FiniteAnimationSpec;FILjava/lang/Object;)Landroidx/compose/animation/ExitTransition;

    move-result-object v1

    invoke-static {v0, v1}, Landroidx/compose/animation/AnimatedContentKt;->togetherWith(Landroidx/compose/animation/EnterTransition;Landroidx/compose/animation/ExitTransition;)Landroidx/compose/animation/ContentTransform;

    move-result-object v0

    sput-object v0, Landroidx/compose/animation/AnimatedContentDefaults;->ContentTransform:Landroidx/compose/animation/ContentTransform;

    return-void
.end method

.method private constructor <init>()V
    .locals 0

    .line 291
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    return-void
.end method


# virtual methods
.method public final getContentTransform$androidx_compose_animation_animation()Landroidx/compose/animation/ContentTransform;
    .locals 0

    .line 303
    sget-object p0, Landroidx/compose/animation/AnimatedContentDefaults;->ContentTransform:Landroidx/compose/animation/ContentTransform;

    return-object p0
.end method

.method public final getSizeAnimationSpec$androidx_compose_animation_animation()Landroidx/compose/animation/core/FiniteAnimationSpec;
    .locals 0
    .annotation system Ldalvik/annotation/Signature;
        value = {
            "()",
            "Landroidx/compose/animation/core/FiniteAnimationSpec<",
            "Landroidx/compose/ui/unit/IntSize;",
            ">;"
        }
    .end annotation

    .line 293
    sget-object p0, Landroidx/compose/animation/AnimatedContentDefaults;->SizeAnimationSpec:Landroidx/compose/animation/core/FiniteAnimationSpec;

    return-object p0
.end method

.method public final getSizeTransform$androidx_compose_animation_animation()Landroidx/compose/animation/SizeTransform;
    .locals 0

    .line 300
    sget-object p0, Landroidx/compose/animation/AnimatedContentDefaults;->SizeTransform:Landroidx/compose/animation/SizeTransform;

    return-object p0
.end method
