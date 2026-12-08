.class public final Landroidx/compose/animation/EnterExitModifierState;
.super Ljava/lang/Object;
.source "EnterExitTransition.kt"


# annotations
.annotation runtime Lkotlin/Metadata;
    d1 = {
        "\u0000\u001e\n\u0002\u0018\u0002\n\u0002\u0010\u0000\n\u0000\n\u0002\u0018\u0002\n\u0000\n\u0002\u0018\u0002\n\u0000\n\u0002\u0018\u0002\n\u0002\u0008\t\u0008\u0001\u0018\u00002\u00020\u0001B\u001f\u0012\u0006\u0010\u0002\u001a\u00020\u0003\u0012\u0006\u0010\u0004\u001a\u00020\u0005\u0012\u0006\u0010\u0006\u001a\u00020\u0007\u00a2\u0006\u0004\u0008\u0008\u0010\tR\u0011\u0010\u0002\u001a\u00020\u0003\u00a2\u0006\u0008\n\u0000\u001a\u0004\u0008\n\u0010\u000bR\u0011\u0010\u0004\u001a\u00020\u0005\u00a2\u0006\u0008\n\u0000\u001a\u0004\u0008\u000c\u0010\rR\u0011\u0010\u0006\u001a\u00020\u0007\u00a2\u0006\u0008\n\u0000\u001a\u0004\u0008\u000e\u0010\u000f\u00a8\u0006\u0010"
    }
    d2 = {
        "Landroidx/compose/animation/EnterExitModifierState;",
        "",
        "transformState",
        "Landroidx/compose/animation/SharedMutableTransformState;",
        "enter",
        "Landroidx/compose/animation/EnterTransition;",
        "exit",
        "Landroidx/compose/animation/ExitTransition;",
        "<init>",
        "(Landroidx/compose/animation/SharedMutableTransformState;Landroidx/compose/animation/EnterTransition;Landroidx/compose/animation/ExitTransition;)V",
        "getTransformState",
        "()Landroidx/compose/animation/SharedMutableTransformState;",
        "getEnter",
        "()Landroidx/compose/animation/EnterTransition;",
        "getExit",
        "()Landroidx/compose/animation/ExitTransition;",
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


# instance fields
.field private final enter:Landroidx/compose/animation/EnterTransition;

.field private final exit:Landroidx/compose/animation/ExitTransition;

.field private final transformState:Landroidx/compose/animation/SharedMutableTransformState;


# direct methods
.method static constructor <clinit>()V
    .locals 1

    sget v0, Landroidx/compose/animation/SharedMutableTransformState;->$stable:I

    sput v0, Landroidx/compose/animation/EnterExitModifierState;->$stable:I

    return-void
.end method

.method public constructor <init>(Landroidx/compose/animation/SharedMutableTransformState;Landroidx/compose/animation/EnterTransition;Landroidx/compose/animation/ExitTransition;)V
    .locals 0

    .line 1286
    invoke-direct {p0}, Ljava/lang/Object;-><init>()V

    .line 1287
    iput-object p1, p0, Landroidx/compose/animation/EnterExitModifierState;->transformState:Landroidx/compose/animation/SharedMutableTransformState;

    .line 1288
    iput-object p2, p0, Landroidx/compose/animation/EnterExitModifierState;->enter:Landroidx/compose/animation/EnterTransition;

    .line 1289
    iput-object p3, p0, Landroidx/compose/animation/EnterExitModifierState;->exit:Landroidx/compose/animation/ExitTransition;

    return-void
.end method


# virtual methods
.method public final getEnter()Landroidx/compose/animation/EnterTransition;
    .locals 0

    .line 1288
    iget-object p0, p0, Landroidx/compose/animation/EnterExitModifierState;->enter:Landroidx/compose/animation/EnterTransition;

    return-object p0
.end method

.method public final getExit()Landroidx/compose/animation/ExitTransition;
    .locals 0

    .line 1289
    iget-object p0, p0, Landroidx/compose/animation/EnterExitModifierState;->exit:Landroidx/compose/animation/ExitTransition;

    return-object p0
.end method

.method public final getTransformState()Landroidx/compose/animation/SharedMutableTransformState;
    .locals 0

    .line 1287
    iget-object p0, p0, Landroidx/compose/animation/EnterExitModifierState;->transformState:Landroidx/compose/animation/SharedMutableTransformState;

    return-object p0
.end method
