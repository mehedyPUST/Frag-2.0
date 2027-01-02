plugins {
    alias(libs.plugins.android.application)
}

val natives: Configuration by configurations.creating

android {
    namespace = "com.fraggo.nativegame.android"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.fraggo.nativegame"
        minSdk = 24
        targetSdk = 36
        versionCode = 2
        versionName = "1.0.0"

        ndk {
            abiFilters += listOf("armeabi-v7a", "arm64-v8a", "x86", "x86_64")
        }
    }

    sourceSets {
        getByName("main") {
            jniLibs.directories.add("libs")
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro",
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    packaging {
        resources {
            excludes += setOf(
                "META-INF/robovm/ios/robovm.xml",
                "META-INF/{AL2.0,LGPL2.1}",
                "META-INF/INDEX.LIST",
            )
        }
    }
}

dependencies {
    implementation(project(":core"))
    implementation(libs.androidx.core.ktx)
    implementation(libs.kotlinx.coroutines.android)
    implementation(libs.gdx.backend.android)

    natives("${libs.gdx.platform.get()}:natives-armeabi-v7a")
    natives("${libs.gdx.platform.get()}:natives-arm64-v8a")
    natives("${libs.gdx.platform.get()}:natives-x86")
    natives("${libs.gdx.platform.get()}:natives-x86_64")
}

// Extracts LibGDX native .so libraries into android/libs/<abi>/ so both
// physical ARM devices and x86_64 Android Studio Emulators can run the APK.
val copyAndroidNatives by tasks.registering {
    val libsDir = layout.projectDirectory.dir("libs")
    val nativeFiles = natives

    inputs.files(nativeFiles)
    outputs.dir(libsDir)

    doFirst {
        val abis = listOf("armeabi-v7a", "arm64-v8a", "x86", "x86_64")
        abis.forEach { abi ->
            libsDir.dir(abi).asFile.mkdirs()
        }
    }

    doLast {
        nativeFiles.resolvedConfiguration.resolvedArtifacts.forEach { artifact ->
            val name = artifact.file.name
            val outputDir = when {
                name.endsWith("natives-armeabi-v7a.jar") -> libsDir.dir("armeabi-v7a").asFile
                name.endsWith("natives-arm64-v8a.jar") -> libsDir.dir("arm64-v8a").asFile
                name.endsWith("natives-x86_64.jar") -> libsDir.dir("x86_64").asFile
                name.endsWith("natives-x86.jar") -> libsDir.dir("x86").asFile
                else -> null
            }
            if (outputDir != null) {
                copy {
                    from(zipTree(artifact.file))
                    into(outputDir)
                    include("*.so")
                }
            }
        }
    }
}

tasks.matching { it.name.contains("merge") && it.name.contains("JniLibFolders") }.configureEach {
    dependsOn(copyAndroidNatives)
}

tasks.matching { it.name == "preBuild" }.configureEach {
    dependsOn(copyAndroidNatives)
}
