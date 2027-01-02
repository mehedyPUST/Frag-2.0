import org.jetbrains.kotlin.gradle.dsl.JvmTarget

plugins {
    alias(libs.plugins.kotlin.jvm)
}

kotlin {
    compilerOptions {
        jvmTarget.set(JvmTarget.JVM_17)
    }
}

java {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
}

dependencies {
    api(libs.gdx)
    api(libs.ktx.app)
    api(libs.ktx.graphics)
    api(libs.ktx.math)
    api(libs.ktx.assets)
    api(libs.ktx.log)
    api(libs.kotlinx.coroutines.core)
}
