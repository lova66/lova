cmake_minimum_required(VERSION 3.19)
project(LOVAMEGASDKSmoke LANGUAGES CXX)

if(NOT DEFINED MEGA_SDK_SOURCE_DIR OR NOT EXISTS "${MEGA_SDK_SOURCE_DIR}/CMakeLists.txt")
  message(FATAL_ERROR "MEGA_SDK_SOURCE_DIR must point to a checked-out official MEGA SDK source tree")
endif()

add_subdirectory("${MEGA_SDK_SOURCE_DIR}" "${CMAKE_BINARY_DIR}/mega-sdk")

add_executable(lova-mega-sdk-smoke sdk-smoke.cpp)
target_compile_features(lova-mega-sdk-smoke PRIVATE cxx_std_17)
target_link_libraries(lova-mega-sdk-smoke PRIVATE MEGA::SDKlib)
